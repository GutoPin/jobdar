import { z } from "zod";
import type { TrackedJob } from "./model";
import { TrackedJobSchema } from "./schema";

const COLUMNS: [
  name: string,
  value: (job: TrackedJob) => string | number | boolean | undefined,
][] = [
  ["company", (job) => job.company],
  ["title", (job) => job.title],
  ["status", (job) => job.status],
  ["remote", (job) => job.remote],
  ["locations", (job) => job.locations.join(", ")],
  ["timezone", (job) => job.timezone],
  ["accepts_latam", (job) => job.acceptsLatam],
  ["visa", (job) => job.visa],
  ["salary_min", (job) => job.salary?.min],
  ["salary_max", (job) => job.salary?.max],
  ["currency", (job) => job.salary?.currency],
  ["period", (job) => job.salary?.period],
  ["salary_text", (job) => job.salary?.raw],
  ["stack", (job) => job.stack.join(", ")],
  ["from_ai", (job) => job.fromAi?.join(", ")],
  ["notes", (job) => job.notes],
  ["url", (job) => job.url],
  ["source", (job) => job.source],
  ["captured_at", (job) => job.capturedAt],
  ["updated_at", (job) => job.updatedAt],
  ["status_at", (job) => job.statusAt],
];

function cell(value: string | number | boolean | undefined): string {
  if (typeof value !== "string") return String(value ?? "");
  // formula injection
  const safe = /^[=+\-@\t\r]/.test(value) ? `'${value}` : value;
  return /[",\r\n]/.test(safe) ? `"${safe.replaceAll('"', '""')}"` : safe;
}

export function toCsv(jobs: TrackedJob[]): string {
  const lines = [
    COLUMNS.map(([name]) => name),
    ...jobs.map((job) => COLUMNS.map(([, value]) => cell(value(job)))),
  ];
  return `${lines.map((line) => line.join(",")).join("\r\n")}\r\n`;
}

export function toJson(jobs: TrackedJob[]): string {
  return JSON.stringify(jobs, null, 2);
}

export function fromJson(text: string): TrackedJob[] | undefined {
  try {
    return z.array(TrackedJobSchema).safeParse(JSON.parse(text)).data;
  } catch {
    return undefined;
  }
}
