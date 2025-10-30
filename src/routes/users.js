import express from "express";
import {
  UserController,
  userUpdateValidation,
} from "../controllers/userController.js";
import { requireAuth, requireRole } from "../middleware/auth.js";
import { handleValidationErrors } from "../middleware/errorHandler.js";
import config from "../config/config.js";

const router = express.Router();

// User management routes (Manager and Admin only)
router.get(
  "/",
  requireAuth,
  requireRole(config.userRoles.MANAGER),
  UserController.index
);
router.get(
  "/create",
  requireAuth,
  requireRole(config.userRoles.ADMIN),
  UserController.showCreate
);
router.post(
  "/",
  requireAuth,
  requireRole(config.userRoles.ADMIN),
  userUpdateValidation,
  handleValidationErrors,
  UserController.create
);

router.get(
  "/:id",
  requireAuth,
  requireRole(config.userRoles.MANAGER),
  UserController.show
);
router.get(
  "/:id/edit",
  requireAuth,
  requireRole(config.userRoles.MANAGER),
  UserController.showEdit
);
router.put(
  "/:id",
  requireAuth,
  requireRole(config.userRoles.MANAGER),
  userUpdateValidation,
  handleValidationErrors,
  UserController.update
);
router.patch(
  "/:id/role",
  requireAuth,
  requireRole(config.userRoles.MANAGER),
  UserController.updateRole
);
router.delete(
  "/:id",
  requireAuth,
  requireRole(config.userRoles.ADMIN),
  UserController.delete
);
router.post(
  "/:id/reset-password",
  requireAuth,
  requireRole(config.userRoles.ADMIN),
  UserController.resetPassword
);

export default router;
