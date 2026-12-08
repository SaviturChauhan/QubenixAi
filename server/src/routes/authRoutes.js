import { Router } from "express";
import {
  login,
  getMe,
  logout,
  updateProfile,
  changePassword,
} from "../controllers/authController.js";
import { protect } from "../middleware/authMiddleware.js";
import { validate } from "../middleware/validateMiddleware.js";
import { loginSchema, updateProfileSchema, changePasswordSchema } from "../validators/schemas.js";
import { createRateLimiter } from "../middleware/rateLimitMiddleware.js";

const loginLimiter = createRateLimiter({
  windowMs: 15 * 60 * 1000,
  max: 30,
  message: "Too many login attempts. Please wait a few minutes and try again.",
});

const router = Router();

router.post("/login", loginLimiter, validate(loginSchema), login);
router.get("/me", protect, getMe);
router.patch("/profile", protect, validate(updateProfileSchema), updateProfile);
router.patch("/password", protect, validate(changePasswordSchema), changePassword);
router.post("/logout", protect, logout);

export default router;
