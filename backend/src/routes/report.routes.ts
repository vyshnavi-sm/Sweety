
import { Router } from "express";
import { reportController } from "../controllers/report.controller.js";
import { authenticate } from "../middleware/auth.middleware.js";

const router = Router();

// All report APIs require authentication
router.use(authenticate);

// Daily report
router.get("/daily", reportController.getDailyReport);

// Month-to-date report
router.get("/month-to-date", reportController.getMonthToDateReport);

// Previous month report
router.get("/monthly", reportController.getMonthlyReport);

export default router;
