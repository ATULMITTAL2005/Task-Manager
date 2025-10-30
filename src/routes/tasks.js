import express from "express";
import {
  TaskController,
  taskValidation,
} from "../controllers/taskController.js";
import {
  requireAuth,
  requireRole,
  requireTaskOwnership,
} from "../middleware/auth.js";
import { handleValidationErrors } from "../middleware/errorHandler.js";
import config from "../config/config.js";

const router = express.Router();

// Task routes
router.get("/", requireAuth, TaskController.index);
router.get("/create", requireAuth, TaskController.showCreate);
router.post(
  "/",
  requireAuth,
  taskValidation,
  handleValidationErrors,
  TaskController.create
);

router.get("/my-tasks", requireAuth, TaskController.myTasks);
router.get("/overdue", requireAuth, TaskController.getOverdueTasks);
router.get("/statistics", requireAuth, TaskController.getStatistics);

router.get("/:id", requireAuth, TaskController.show);
router.get("/:id/edit", requireAuth, TaskController.showEdit);
router.put(
  "/:id",
  requireAuth,
  taskValidation,
  handleValidationErrors,
  TaskController.update
);
router.patch("/:id/status", requireAuth, TaskController.updateStatus);
router.delete("/:id", requireAuth, TaskController.delete);

export default router;
