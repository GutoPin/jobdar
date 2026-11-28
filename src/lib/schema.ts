import { z } from "zod";

/**
 * Runtime twin of the types in `model.ts`. A type is erased when the code is
 * built, so data that arrives in a message is checked against these instead.
 * A test keeps the two from drifting apart.
 */
const SalarySchema = z.object({
  min: z.number().optional(),
  max: z.number().optional(),
  currency: z.string(),
  period: z.enum(["year", "month", "hour"]),
  raw: z.string(),
});

export const JobPostSchema = z.object({
  id: z.string().min(1),
  // the board renders this as a link: nothing but http(s) may get in
  url: z.httpUrl(),
  source: z.string(),
  company: z.string().optional(),
  title: z.string().optional(),
  stack: z.array(z.string()),
  salary: SalarySchema.optional(),
  remote: z.enum(["remote", "hybrid", "onsite", "unknown"]),
  locations: z.array(z.string()),
  timezone: z.string().optional(),
  visa: z.boolean().optional(),
  acceptsLatam: z.union([z.boolean(), z.literal("unknown")]).optional(),
  capturedAt: z.string(),
});

/** What the profile form may save: checked before it reaches the database. */
export const ProfileSchema = z.object({
  stack: z.array(z.string()),
  minSalary: SalarySchema.optional(),
  country: z.string().min(1),
  timezone: z.string().min(1),
  remoteOnly: z.boolean(),
});

export const StoreRequestSchema = z.discriminatedUnion("type", [
  z.object({ type: z.literal("jobdar/save"), job: JobPostSchema }),
  z.object({ type: z.literal("jobdar/saved"), ids: z.array(z.string()) }),
  z.object({ type: z.literal("jobdar/profile") }),
]);
