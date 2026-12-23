
import { reportService } from "../src/services/report.service.js";

describe("Report Statistics", () => {
  test("should calculate highest, lowest and average glucose values", () => {
    const readings = [
      { value: 100 },
      { value: 120 },
      { value: 140 },
    ];

    const result = reportService.calculateStatistics(readings);

    expect(result).toEqual({
      highest: 140,
      lowest: 100,
      average: 120,
      count: 3,
    });
  });

  test("should return empty statistics when there are no readings", () => {
    const result = reportService.calculateStatistics([]);

    expect(result).toEqual({
      highest: null,
      lowest: null,
      average: null,
      count: 0,
    });
  });

  test("should round average to one decimal place", () => {
    const readings = [
      { value: 100 },
      { value: 110 },
      { value: 120 },
    ];

    const result = reportService.calculateStatistics(readings);

    expect(result.average).toBe(110);
  });
});
