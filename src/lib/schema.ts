import { z } from "zod";
import { offsetOf } from "../match/timezone";
import { STATUSES } from "./board";
import { SHOW } from "./thread";

// zod's eval probe trips the csp
z.config({ jitless: true });

const SalarySchema = z.object({
  min: z.number().optional(),
  max: z.number().optional(),
  currency: z.string(),
  period: z.enum(["year", "month", "hour"]),
  raw: z.string(),
});

export const JobPostSchema = z.object({
  id: z.string().min(1),
  // rendered as a link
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

export const TrackedJobSchema = JobPostSchema.extend({
  status: z.enum(STATUSES),
  statusAt: z.string().optional(),
  notes: z.string().optional(),
  updatedAt: z.string(),
});

export const ProfileSchema = z.object({
  stack: z.array(z.string()),
  minSalary: SalarySchema.optional(),
  country: z.string().min(1),
  // an unknown zone would never count, and say nothing
  timezone: z.string().refine((zone) => offsetOf(zone) !== undefined),
  remoteOnly: z.boolean(),
  relocate: z.boolean().optional(),
});

export const AiAnswerSchema = z.object({
  salary: z.string().nullable(),
  remote: z.string().nullable(),
  location: z.string().nullable(),
});
export type AiAnswer = z.infer<typeof AiAnswerSchema>;

export const ViewSchema = z.object({
  show: z.enum(SHOW),
  fresh: z.boolean(),
  dismissed: z.boolean(),
});

const Id = z.string().min(1).max(64);

export const StoreRequestSchema = z.discriminatedUnion("type", [
  z.object({ type: z.literal("jobdar/save"), job: JobPostSchema }),
  z.object({ type: z.literal("jobdar/saved"), ids: z.array(z.string()) }),
  z.object({
    type: z.literal("jobdar/visit"),
    ids: z.array(Id).max(5000),
    posted: z.record(Id, z.string().max(40)),
  }),
  z.object({
    type: z.literal("jobdar/dismiss"),
    id: Id,
    dismissed: z.boolean(),
  }),
  z.object({ type: z.literal("jobdar/view"), view: ViewSchema }),
  z.object({ type: z.literal("jobdar/profile") }),
  z.object({ type: z.literal("jobdar/ai") }),
  z.object({
    type: z.literal("jobdar/fill"),
    job: JobPostSchema,
    text: z.string().min(1).max(60_000),
  }),
]);
