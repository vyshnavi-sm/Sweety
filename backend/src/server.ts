
import "dotenv/config";
import express from "express";
import cors from "cors";
import { prisma } from "./config/database.js";
import authRoutes from "./routes/auth.routes.js";
import readingRoutes from "./routes/reading.routes.js";
import reportRoutes from "./routes/report.routes.js";

const app = express();

app.use(cors());
app.use(express.json());

// API routes
app.use("/api/auth", authRoutes);
app.use("/api/readings", readingRoutes);

// Home route
app.get("/", (_req, res) => {
  res.status(200).json({
    success: true,
    message: "Sweety Blood Glucose Tracker API is running",
  });
});

// Database health check
app.get("/api/health", async (_req, res) => {
  try {
    await prisma.$connect();

    res.status(200).json({
      success: true,
      message: "Server and database connected successfully",
    });
  } catch (error) {
    console.error("Database connection failed:", error);

    res.status(500).json({
      success: false,
      message: "Database connection failed",
    });
  }
});
app.use("/api/reports", reportRoutes);

const PORT = Number(process.env.PORT) || 5001;

app.listen(PORT, () => {
  console.log(`Sweety API running on http://localhost:${PORT}`);
});
