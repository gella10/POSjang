import jwt from "jsonwebtoken";
import pool from "../config/db.js";
import { asyncHandler } from "../utils/helpers.js";

export const authenticate = asyncHandler(async (req, res, next) => {
  const header = req.headers.authorization || "";
  const token = header.startsWith("Bearer ")
    ? header.slice(7)
    : null;

  if (!token) {
    return res.status(401).json({
      message: "Authentication required.",
    });
  }

  let decoded;

  try {
    decoded = jwt.verify(token, process.env.JWT_SECRET);
  } catch {
    return res.status(401).json({
      message: "Invalid or expired session.",
    });
  }

  const { rows } = await pool.query(
    `SELECT id, full_name, role, is_active, password_changed_at
     FROM users
     WHERE id = $1`,
    [decoded.id]
  );

  const currentUser = rows[0];

  if (!currentUser || !currentUser.is_active) {
    return res.status(401).json({
      message: "Your account is inactive or unavailable. Please log in again.",
    });
  }

  // JWT iat uses whole seconds. Compare at the same precision
  // to avoid rejecting a fresh session after a password change.
  const passwordChangedAtSeconds = currentUser.password_changed_at
    ? Math.floor(
        new Date(currentUser.password_changed_at).getTime() / 1000
      )
    : null;

  if (
    passwordChangedAtSeconds !== null &&
    (!decoded.iat || decoded.iat < passwordChangedAtSeconds)
  ) {
    return res.status(401).json({
      message: "Your password has changed. Please log in again.",
    });
  }

  req.user = {
    ...decoded,
    id: currentUser.id,
    name: currentUser.full_name,
    role: currentUser.role,
  };

  next();
});

export function authorize(...roles) {
  return (req, res, next) => {
    if (!req.user || !roles.includes(req.user.role)) {
      return res.status(403).json({
        message: "You do not have permission to perform this action.",
      });
    }

    next();
  };
}

export const loadCurrentUser = asyncHandler(async (req, res, next) => next());