import type { TrackedJob } from "./model";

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
];

function cell(value: string | number | boolean | undefined): string {
  if (typeof value !== "string") return String(value ?? "");
  // A spreadsheet runs a cell that starts like this as a formula, and the text
  // comes from a web page. The apostrophe makes it plain text again.
  const safe = /^[=+\-@\t\r]/.test(value) ? `'${value}` : value;
  return /[",\r\n]/.test(safe) ? `"${safe.replaceAll('"', '""')}"` : safe;
}

/** One line per job, in the format of RFC 4180. */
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
