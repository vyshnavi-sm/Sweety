
import type { Request, Response } from "express";
import { readingService } from "../services/reading.service.js";
import { createReadingSchema } from "../validators/reading.validator.js";

export const readingController = {
  // Create a new glucose reading
  async createReading(req: Request, res: Response): Promise<void> {
    try {
      const userId = res.locals.userId as string;

      const validation = createReadingSchema.safeParse(req.body);

      if (!validation.success) {
        res.status(400).json({
          success: false,
          message: "Invalid reading details",
          errors: validation.error.issues,
        });
        return;
      }

      const reading = await readingService.createReading(
        userId,
        validation.data
      );

      res.status(201).json({
        success: true,
        message: "Glucose reading added successfully",
        data: reading,
      });
    } catch (error) {
      const message =
        error instanceof Error ? error.message : "Failed to add reading";

      res.status(400).json({
        success: false,
        message,
      });
    }
  },

  // Get all glucose readings
  async getAllReadings(_req: Request, res: Response): Promise<void> {
    try {
      const userId = res.locals.userId as string;

      const readings = await readingService.getAllReadings(userId);

      res.status(200).json({
        success: true,
        data: readings,
      });
    } catch {
      res.status(500).json({
        success: false,
        message: "Failed to fetch readings",
      });
    }
  },

  // Update an existing glucose reading
  async updateReading(req: Request, res: Response): Promise<void> {
    try {
      const userId = res.locals.userId as string;
      const id = req.params.id;

      if (typeof id !== "string") {
        res.status(400).json({
          success: false,
          message: "Invalid reading ID",
        });
        return;
      }

      const validation = createReadingSchema.safeParse(req.body);

      if (!validation.success) {
        res.status(400).json({
          success: false,
          message: "Invalid reading details",
          errors: validation.error.issues,
        });
        return;
      }

      const reading = await readingService.updateReading(
        id,
        userId,
        validation.data
      );

      res.status(200).json({
        success: true,
        message: "Reading updated successfully",
        data: reading,
      });
    } catch (error) {
      const message =
        error instanceof Error ? error.message : "Failed to update reading";

      res.status(400).json({
        success: false,
        message,
      });
    }
  },

  // Delete an existing glucose reading
  async deleteReading(req: Request, res: Response): Promise<void> {
    try {
      const userId = res.locals.userId as string;
      const id = req.params.id;

      if (typeof id !== "string") {
        res.status(400).json({
          success: false,
          message: "Invalid reading ID",
        });
        return;
      }

      const result = await readingService.deleteReading(id, userId);

      res.status(200).json({
        success: true,
        message: result.message,
      });
    } catch (error) {
      const message =
        error instanceof Error ? error.message : "Failed to delete reading";

      res.status(400).json({
        success: false,
        message,
      });
    }
  },
};
