import { Router } from "express";
import { rateLimit } from "express-rate-limit";

import {
  login,
  me,
  forgotPassword,
  completePasswordReset,
  createUser,
  listUsers,
  updateStaff,
  updateStaffStatus,
  resetStaffPassword,
} from "../controllers/authController.js";

import { authenticate, authorize } from "../middleware/auth.js";

const router = Router();

const passwordResetLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 5,
  standardHeaders: true,
  legacyHeaders: false,
  message: {
    message: "Too many password reset requests. Please try again later.",
  },
});

router.post("/login", login);

// Public password reset endpoints.
router.post("/forgot-password", passwordResetLimiter, forgotPassword);
router.post("/reset-password", completePasswordReset);

// Authenticated account endpoint.
router.get("/me", authenticate, me);

// Owner-only staff management.
router.post("/users", authenticate, authorize("OWNER"), createUser);
router.get("/users", authenticate, authorize("OWNER"), listUsers);

router.patch("/users/:id", authenticate, authorize("OWNER"), updateStaff);
router.patch(
  "/users/:id/status",
  authenticate,
  authorize("OWNER"),
  updateStaffStatus
);
router.patch(
  "/users/:id/password",
  authenticate,
  authorize("OWNER"),
  resetStaffPassword
);

export default router;