
import type { Request, Response } from "express";
import { reportService } from "../services/report.service.js";

export const reportController = {
  // Daily report
  async getDailyReport(req: Request, res: Response): Promise<void> {
    try {
      const userId = res.locals.userId as string;
      const date = req.query.date;

      if (typeof date !== "string") {
        res.status(400).json({
          success: false,
          message: "Please provide a valid date",
        });
        return;
      }

      const report = await reportService.getDailyReport(userId, date);

      res.status(200).json({
        success: true,
        data: report,
      });
    } catch {
      res.status(500).json({
        success: false,
        message: "Failed to generate daily report",
      });
    }
  },

  // Month-to-date report
  async getMonthToDateReport(req: Request, res: Response): Promise<void> {
    try {
      const userId = res.locals.userId as string;
      const date = req.query.date;

      if (typeof date !== "string") {
        res.status(400).json({
          success: false,
          message: "Please provide a valid date",
        });
        return;
      }

      const report = await reportService.getMonthToDateReport(
        userId,
        date
      );

      res.status(200).json({
        success: true,
        data: report,
      });
    } catch {
      res.status(500).json({
        success: false,
        message: "Failed to generate month-to-date report",
      });
    }
  },

  // Previous month report
  async getMonthlyReport(_req: Request, res: Response): Promise<void> {
    try {
      const userId = res.locals.userId as string;

      const report = await reportService.getMonthlyReport(userId);

      res.status(200).json({
        success: true,
        data: report,
      });
    } catch {
      res.status(500).json({
        success: false,
        message: "Failed to generate monthly report",
      });
    }
  },
};
