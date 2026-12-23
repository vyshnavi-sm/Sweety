
import { Router } from "express";
import { readingController } from "../controllers/reading.controller.js";
import { authenticate } from "../middleware/auth.middleware.js";

const router = Router();

// All reading routes require authentication
router.use(authenticate);

// Add a new reading
router.post("/", readingController.createReading);

// Get all readings
router.get("/", readingController.getAllReadings);

// Update a reading
router.put("/:id", readingController.updateReading);

// Delete a reading
router.delete("/:id", readingController.deleteReading);

export default router;
