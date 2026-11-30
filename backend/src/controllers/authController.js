import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import crypto from "node:crypto";
import { z } from "zod";
import pool from "../config/db.js";
import { asyncHandler } from "../utils/helpers.js";
import {
  isMailerConfigured,
  sendPasswordResetEmail,
} from "../config/mailer.js";

const loginSchema = z.object({
  email: z.string().email(),
  password: z.string().min(1),
});

const createStaffSchema = z.object({
  fullName: z.string().trim().min(2).max(120),
  email: z.string().trim().email(),
  password: z.string().min(8).max(128),
});

const updateStaffSchema = z.object({
  fullName: z.string().trim().min(2).max(120),
  email: z.string().trim().email(),
});

const staffStatusSchema = z.object({
  isActive: z.boolean(),
});

const resetPasswordSchema = z.object({
  password: z.string().min(8).max(128),
});

const forgotPasswordSchema = z.object({
  email: z.string().trim().email(),
});

const completePasswordResetSchema = z.object({
  token: z.string().regex(/^[a-f0-9]{64}$/i),
  password: z.string().min(8).max(128),
});

const validId = (id) => /^\d+$/.test(String(id));

const genericResetMessage =
  "If that email is registered, a password reset link has been sent.";

export const login = asyncHandler(async (req, res) => {
  const parsed = loginSchema.safeParse(req.body);

  if (!parsed.success) {
    return res.status(400).json({
      message: "Enter a valid email and password.",
    });
  }

  const email = parsed.data.email.toLowerCase();

  const { rows } = await pool.query(
    `SELECT id, full_name, email, password_hash, role, is_active,
            password_changed_at
     FROM users
     WHERE email = $1`,
    [email]
  );

  const user = rows[0];

  if (
    !user ||
    !user.is_active ||
    !(await bcrypt.compare(parsed.data.password, user.password_hash))
  ) {
    return res.status(401).json({
      message: "Invalid email or password.",
    });
  }

  const token = jwt.sign(
    {
      id: user.id,
      name: user.full_name,
      role: user.role,
    },
    process.env.JWT_SECRET,
    {
      expiresIn: process.env.JWT_EXPIRES_IN || "12h",
    }
  );

  res.json({
    token,
    user: {
      id: user.id,
      fullName: user.full_name,
      email: user.email,
      role: user.role,
    },
  });
});

export const me = asyncHandler(async (req, res) => {
  const { rows } = await pool.query(
    `SELECT id, full_name, email, role, is_active
     FROM users
     WHERE id = $1`,
    [req.user.id]
  );

  const user = rows[0];

  if (!user || !user.is_active) {
    return res.status(401).json({
      message: "Account is unavailable.",
    });
  }

  res.json({
    id: user.id,
    fullName: user.full_name,
    email: user.email,
    role: user.role,
  });
});

// Request a password-reset email.
// The response does not disclose whether an account exists.
export const forgotPassword = asyncHandler(async (req, res) => {
  const parsed = forgotPasswordSchema.safeParse(req.body);

  if (!parsed.success) {
    return res.status(400).json({
      message: "Enter a valid email address.",
    });
  }

  // Return the same service response for every address when SMTP
  // is unavailable. Never generate or expose reset tokens in logs.
  if (!isMailerConfigured()) {
    return res.status(503).json({
      message: "Password reset is temporarily unavailable. Please try again later.",
    });
  }

  const email = parsed.data.email.toLowerCase();

  const { rows } = await pool.query(
    `SELECT id, email
     FROM users
     WHERE email = $1 AND is_active = TRUE`,
    [email]
  );

  const user = rows[0];

  if (!user) {
    return res.json({ message: genericResetMessage });
  }

  const rawToken = crypto.randomBytes(32).toString("hex");
  const tokenHash = crypto
    .createHash("sha256")
    .update(rawToken)
    .digest("hex");

  const client = await pool.connect();

  try {
    await client.query("BEGIN");

    await client.query(
      `UPDATE password_reset_tokens
       SET used_at = NOW()
       WHERE user_id = $1 AND used_at IS NULL`,
      [user.id]
    );

    await client.query(
      `INSERT INTO password_reset_tokens
         (user_id, token_hash, expires_at)
       VALUES ($1, $2, NOW() + INTERVAL '30 minutes')`,
      [user.id, tokenHash]
    );

    await client.query("COMMIT");
  } catch (error) {
    await client.query("ROLLBACK");
    throw error;
  } finally {
    client.release();
  }

  const frontendUrl = process.env.FRONTEND_URL.replace(/\/+$/, "");
  const resetUrl = new URL(frontendUrl);
  resetUrl.searchParams.set("resetToken", rawToken);

  try {
    await sendPasswordResetEmail({
      to: user.email,
      resetUrl: resetUrl.toString(),
    });
  } catch (error) {
    // Invalidate the token if email delivery fails.
    await pool.query(
      `UPDATE password_reset_tokens
       SET used_at = NOW()
       WHERE token_hash = $1 AND used_at IS NULL`,
      [tokenHash]
    );

    console.error("Password reset email delivery failed:", error.message);
  }

  res.json({ message: genericResetMessage });
});

// Complete a password reset using a valid, unused, unexpired token.
export const completePasswordReset = asyncHandler(async (req, res) => {
  const parsed = completePasswordResetSchema.safeParse(req.body);

  if (!parsed.success) {
    return res.status(400).json({
      message: "Invalid reset request. Use a valid reset link and a password of at least 8 characters.",
    });
  }

  const tokenHash = crypto
    .createHash("sha256")
    .update(parsed.data.token)
    .digest("hex");

  const passwordHash = await bcrypt.hash(parsed.data.password, 12);
  const client = await pool.connect();

  try {
    await client.query("BEGIN");

    const { rows } = await client.query(
      `SELECT prt.id, prt.user_id
       FROM password_reset_tokens prt
       INNER JOIN users u ON u.id = prt.user_id
       WHERE prt.token_hash = $1
         AND prt.used_at IS NULL
         AND prt.expires_at > NOW()
         AND u.is_active = TRUE
       FOR UPDATE OF prt`,
      [tokenHash]
    );

    const reset = rows[0];

    if (!reset) {
      await client.query("ROLLBACK");

      return res.status(400).json({
        message: "This password reset link is invalid, expired, or already used.",
      });
    }

    const update = await client.query(
      `UPDATE users
       SET password_hash = $1,
           password_changed_at = NOW()
       WHERE id = $2 AND is_active = TRUE
       RETURNING id`,
      [passwordHash, reset.user_id]
    );

    if (!update.rows[0]) {
      await client.query("ROLLBACK");

      return res.status(400).json({
        message: "This password reset link is invalid, expired, or already used.",
      });
    }

    await client.query(
      `UPDATE password_reset_tokens
       SET used_at = NOW()
       WHERE user_id = $1 AND used_at IS NULL`,
      [reset.user_id]
    );

    await client.query("COMMIT");

    res.json({
      message: "Your password has been reset successfully. Please log in with your new password.",
    });
  } catch (error) {
    await client.query("ROLLBACK");
    throw error;
  } finally {
    client.release();
  }
});

// Only STAFF accounts can be created through this endpoint.
export const createUser = asyncHandler(async (req, res) => {
  const parsed = createStaffSchema.safeParse(req.body);

  if (!parsed.success) {
    return res.status(400).json({
      message: "Provide a valid name, email and password (minimum 8 characters).",
    });
  }

  const hash = await bcrypt.hash(parsed.data.password, 12);

  try {
    const { rows } = await pool.query(
      `INSERT INTO users (full_name, email, password_hash, role)
       VALUES ($1, $2, $3, 'STAFF')
       RETURNING id, full_name, email, role, is_active, created_at`,
      [
        parsed.data.fullName,
        parsed.data.email.toLowerCase(),
        hash,
      ]
    );

    const user = rows[0];

    res.status(201).json({
      id: user.id,
      fullName: user.full_name,
      email: user.email,
      role: user.role,
      isActive: user.is_active,
      createdAt: user.created_at,
    });
  } catch (err) {
    if (err.code === "23505") {
      return res.status(409).json({
        message: "Email is already registered.",
      });
    }

    throw err;
  }
});

// Return staff accounts only. Never return password hashes.
export const listUsers = asyncHandler(async (_req, res) => {
  const { rows } = await pool.query(
    `SELECT id, full_name, email, role, is_active, created_at
     FROM users
     WHERE role = 'STAFF'
     ORDER BY full_name ASC`
  );

  res.json(
    rows.map((user) => ({
      id: user.id,
      fullName: user.full_name,
      email: user.email,
      role: user.role,
      isActive: user.is_active,
      createdAt: user.created_at,
    }))
  );
});

// Edit a staff member's name and email.
export const updateStaff = asyncHandler(async (req, res) => {
  if (!validId(req.params.id)) {
    return res.status(400).json({ message: "Invalid staff account ID." });
  }

  const parsed = updateStaffSchema.safeParse(req.body);

  if (!parsed.success) {
    return res.status(400).json({
      message: "Provide a valid name and email address.",
    });
  }

  try {
    const { rows } = await pool.query(
      `UPDATE users
       SET full_name = $1, email = $2
       WHERE id = $3 AND role = 'STAFF'
       RETURNING id, full_name, email, role, is_active, created_at`,
      [
        parsed.data.fullName,
        parsed.data.email.toLowerCase(),
        req.params.id,
      ]
    );

    if (!rows[0]) {
      return res.status(404).json({
        message: "Staff account not found.",
      });
    }

    const user = rows[0];

    res.json({
      id: user.id,
      fullName: user.full_name,
      email: user.email,
      role: user.role,
      isActive: user.is_active,
      createdAt: user.created_at,
    });
  } catch (err) {
    if (err.code === "23505") {
      return res.status(409).json({
        message: "Email is already registered.",
      });
    }

    throw err;
  }
});

// Activate or deactivate a staff account.
export const updateStaffStatus = asyncHandler(async (req, res) => {
  if (!validId(req.params.id)) {
    return res.status(400).json({ message: "Invalid staff account ID." });
  }

  const parsed = staffStatusSchema.safeParse(req.body);

  if (!parsed.success) {
    return res.status(400).json({
      message: "A valid active status is required.",
    });
  }

  const { rows } = await pool.query(
    `UPDATE users
     SET is_active = $1
     WHERE id = $2 AND role = 'STAFF'
     RETURNING id, full_name, email, role, is_active, created_at`,
    [parsed.data.isActive, req.params.id]
  );

  if (!rows[0]) {
    return res.status(404).json({
      message: "Staff account not found.",
    });
  }

  const user = rows[0];

  res.json({
    id: user.id,
    fullName: user.full_name,
    email: user.email,
    role: user.role,
    isActive: user.is_active,
    createdAt: user.created_at,
  });
});

// Owner can set a new password without seeing the old password.
// Existing sessions are invalidated by updating password_changed_at.
export const resetStaffPassword = asyncHandler(async (req, res) => {
  if (!validId(req.params.id)) {
    return res.status(400).json({ message: "Invalid staff account ID." });
  }

  const parsed = resetPasswordSchema.safeParse(req.body);

  if (!parsed.success) {
    return res.status(400).json({
      message: "Password must be between 8 and 128 characters.",
    });
  }

  const hash = await bcrypt.hash(parsed.data.password, 12);

  const result = await pool.query(
    `UPDATE users
     SET password_hash = $1,
         password_changed_at = NOW()
     WHERE id = $2 AND role = 'STAFF'
     RETURNING id`,
    [hash, req.params.id]
  );

  if (!result.rows[0]) {
    return res.status(404).json({
      message: "Staff account not found.",
    });
  }

  res.json({
    message: "Staff password has been reset successfully.",
  });
});