import express from "express";
import {
  AuthController,
  registerValidation,
  loginValidation,
} from "../controllers/authController.js";
import { requireAuth, requireGuest } from "../middleware/auth.js";
import { handleValidationErrors } from "../middleware/errorHandler.js";

const router = express.Router();

// Authentication routes
router.get("/login", requireGuest, AuthController.showLogin);
router.post(
  "/login",
  requireGuest,
  loginValidation,
  handleValidationErrors,
  AuthController.login
);

router.get("/register", requireGuest, AuthController.showRegister);
router.post(
  "/register",
  requireGuest,
  registerValidation,
  handleValidationErrors,
  AuthController.register
);

router.post("/logout", requireAuth, AuthController.logout);

// Profile routes
router.get("/profile", requireAuth, AuthController.showProfile);
router.post("/profile", requireAuth, AuthController.updateProfile);
router.post("/change-password", requireAuth, AuthController.changePassword);

export default router;
