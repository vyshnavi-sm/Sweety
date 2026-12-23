
import { prisma } from "../config/database.js";

export const readingRepository = {
  // Create a new glucose reading
  async createReading(data: {
    userId: string;
    date: Date;
    slot:
      | "MORNING_FASTING"
      | "AFTER_BREAKFAST"
      | "AFTER_LUNCH"
      | "AFTER_DINNER";
    value: number;
  }) {
    return prisma.reading.create({
      data,
    });
  },

  // Get all readings for a particular user
  async findAllByUser(userId: string) {
    return prisma.reading.findMany({
      where: { userId },
      orderBy: [
        { date: "desc" },
        { createdAt: "desc" },
      ],
    });
  },

  // Find a reading by ID and user ID
  async findById(id: string, userId: string) {
    return prisma.reading.findFirst({
      where: {
        id,
        userId,
      },
    });
  },

  // Update a reading
  async updateReading(
    id: string,
    userId: string,
    data: {
      date?: Date;
      slot?: 
        | "MORNING_FASTING"
        | "AFTER_BREAKFAST"
        | "AFTER_LUNCH"
        | "AFTER_DINNER";
      value?: number;
    }
  ) {
    return prisma.reading.updateMany({
      where: {
        id,
        userId,
      },
      data,
    });
  },

  // Delete a reading
  async deleteReading(id: string, userId: string) {
    return prisma.reading.deleteMany({
      where: {
        id,
        userId,
      },
    });
  },
};
