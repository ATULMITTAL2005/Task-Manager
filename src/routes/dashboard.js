import express from "express";
import { DashboardController } from "../controllers/dashboardController.js";
import { requireAuth } from "../middleware/auth.js";

const router = express.Router();

// Dashboard routes
router.get("/", requireAuth, DashboardController.index);
router.get("/data", requireAuth, DashboardController.getData);

export default router;
