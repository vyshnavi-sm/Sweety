
import { readingRepository } from "../repositories/reading.repository.js";
import type { CreateReadingInput } from "../validators/reading.validator.js";

export const readingService = {
  // Create a glucose reading
  async createReading(userId: string, data: CreateReadingInput) {
    const readingDate = new Date(`${data.date}T00:00:00.000Z`);

    // Check whether the same slot already exists for that day
    const existingReadings = await readingRepository.findAllByUser(userId);

    const duplicate = existingReadings.some(
      (reading) =>
        reading.date.toISOString().slice(0, 10) === data.date &&
        reading.slot === data.slot
    );

    if (duplicate) {
      throw new Error("A reading already exists for this time slot");
    }

    // Maximum 4 readings per day
    const dailyCount = existingReadings.filter(
      (reading) =>
        reading.date.toISOString().slice(0, 10) === data.date
    ).length;

    if (dailyCount >= 4) {
      throw new Error("Maximum 4 readings allowed per day");
    }

    return readingRepository.createReading({
      userId,
      date: readingDate,
      slot: data.slot,
      value: data.value,
    });
  },

  // Get all readings
  async getAllReadings(userId: string) {
    return readingRepository.findAllByUser(userId);
  },

  // Update a reading
  async updateReading(
    id: string,
    userId: string,
    data: CreateReadingInput
  ) {
    const existing = await readingRepository.findById(id, userId);

    if (!existing) {
      throw new Error("Reading not found");
    }

    const existingReadings = await readingRepository.findAllByUser(userId);

    const duplicate = existingReadings.some(
      (reading) =>
        reading.id !== id &&
        reading.date.toISOString().slice(0, 10) === data.date &&
        reading.slot === data.slot
    );

    if (duplicate) {
      throw new Error("A reading already exists for this time slot");
    }

    return readingRepository.updateReading(id, userId, {
      date: new Date(`${data.date}T00:00:00.000Z`),
      slot: data.slot,
      value: data.value,
    });
  },

  // Delete a reading
  async deleteReading(id: string, userId: string) {
    const existing = await readingRepository.findById(id, userId);

    if (!existing) {
      throw new Error("Reading not found");
    }

    await readingRepository.deleteReading(id, userId);

    return { message: "Reading deleted successfully" };
  },
};
