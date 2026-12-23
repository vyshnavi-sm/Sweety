
import { readingRepository } from "../repositories/reading.repository.js";

export const reportService = {
  // Calculate report statistics
  calculateStatistics(readings: { value: number }[]) {
    if (readings.length === 0) {
      return {
        highest: null,
        lowest: null,
        average: null,
        count: 0,
      };
    }

    const values = readings.map((reading) => reading.value);

    const highest = Math.max(...values);
    const lowest = Math.min(...values);

    const average =
      Math.round(
        (values.reduce((total, value) => total + value, 0) /
          values.length) *
          10
      ) / 10;

    return {
      highest,
      lowest,
      average,
      count: readings.length,
    };
  },

  // Daily report
  async getDailyReport(userId: string, date: string) {
    const allReadings = await readingRepository.findAllByUser(userId);

    const readings = allReadings.filter(
      (reading) => reading.date.toISOString().slice(0, 10) === date
    );

    return {
      type: "daily",
      date,
      statistics: this.calculateStatistics(readings),
      readings,
    };
  },

  // Month-to-date report
  async getMonthToDateReport(userId: string, date: string) {
    const allReadings = await readingRepository.findAllByUser(userId);

    const selectedDate = new Date(`${date}T00:00:00.000Z`);

    const year = selectedDate.getUTCFullYear();
    const month = selectedDate.getUTCMonth();

    const startDate = new Date(
      Date.UTC(year, month, 1)
    );

    const readings = allReadings.filter((reading) => {
      return (
        reading.date >= startDate &&
        reading.date <= selectedDate
      );
    });

    return {
      type: "month-to-date",
      startDate: startDate.toISOString().slice(0, 10),
      endDate: date,
      statistics: this.calculateStatistics(readings),
      readings,
    };
  },

  // Previous calendar month report
  async getMonthlyReport(userId: string) {
    const allReadings = await readingRepository.findAllByUser(userId);

    const now = new Date();

    const startDate = new Date(
      Date.UTC(now.getUTCFullYear(), now.getUTCMonth() - 1, 1)
    );

    const endDate = new Date(
      Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), 1)
    );

    const readings = allReadings.filter(
      (reading) =>
        reading.date >= startDate && reading.date < endDate
    );

    return {
      type: "monthly",
      startDate: startDate.toISOString().slice(0, 10),
      endDate: new Date(endDate.getTime() - 86400000)
        .toISOString()
        .slice(0, 10),
      statistics: this.calculateStatistics(readings),
      readings,
    };
  },
};
