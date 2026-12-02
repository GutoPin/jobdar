import { z } from "zod";

// Zod tests whether it may use eval; an extension page may not, and logs an error
z.config({ jitless: true });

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
  fromAi: z.array(z.string()).optional(),
});

/** What the profile form may save: checked before it reaches the database. */
export const ProfileSchema = z.object({
  stack: z.array(z.string()),
  minSalary: SalarySchema.optional(),
  country: z.string().min(1),
  timezone: z.string().min(1),
  remoteOnly: z.boolean(),
});

/**
 * What the model answers: one plain phrase per question, or null when the post
 * does not say. Phrases, not numbers: `fill` in `ai.ts` reads them with the
 * same parsers a post is read with, so the model only rewrites and the
 * parsers decide.
 */
export const AiAnswerSchema = z.object({
  salary: z.string().nullable(),
  remote: z.string().nullable(),
  location: z.string().nullable(),
});
export type AiAnswer = z.infer<typeof AiAnswerSchema>;

export const StoreRequestSchema = z.discriminatedUnion("type", [
  z.object({ type: z.literal("jobdar/save"), job: JobPostSchema }),
  z.object({ type: z.literal("jobdar/saved"), ids: z.array(z.string()) }),
  z.object({ type: z.literal("jobdar/profile") }),
  z.object({ type: z.literal("jobdar/ai") }),
  z.object({
    type: z.literal("jobdar/fill"),
    job: JobPostSchema,
    // The text comes from a web page and every character of it is paid for.
    // No job post is this long; one that is, is not sent at all.
    text: z.string().min(1).max(60_000),
  }),
]);
