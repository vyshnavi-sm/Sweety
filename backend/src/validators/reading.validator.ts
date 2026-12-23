
import { z } from "zod";

const today = new Date();
const todayString = [
  today.getFullYear(),
  String(today.getMonth() + 1).padStart(2, "0"),
  String(today.getDate()).padStart(2, "0"),
].join("-");

export const createReadingSchema = z.object({
  date: z.iso.date().refine(
    (date) => date <= todayString,
    "Future dates are not allowed"
  ),

  slot: z.enum([
    "MORNING_FASTING",
    "AFTER_BREAKFAST",
    "AFTER_LUNCH",
    "AFTER_DINNER",
  ]),

  value: z.number()
    .int("Blood glucose value must be a whole number")
    .min(40, "Minimum glucose value is 40 mg/dL")
    .max(600, "Maximum glucose value is 600 mg/dL"),
});

export type CreateReadingInput = z.infer<
  typeof createReadingSchema
>;
