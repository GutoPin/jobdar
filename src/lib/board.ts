import type { Remote, Status, TrackedJob } from "./model";

export const STATUSES: Status[] = [
  "saved",
  "applied",
  "interview",
  "offer",
  "rejected",
];

export interface Filters {
  text: string;
  tech: string;
  remote: Remote | "";
  withSalary: boolean;
}

export const NO_FILTERS: Filters = {
  text: "",
  tech: "",
  remote: "",
  withSalary: false,
};

export const plain = (text: string) =>
  text.normalize("NFD").replace(/\p{M}/gu, "").toLowerCase();

export function filterJobs(jobs: TrackedJob[], filters: Filters): TrackedJob[] {
  const text = plain(filters.text.trim());
  return jobs.filter(
    (job) =>
      (!filters.tech || job.stack.includes(filters.tech)) &&
      (!filters.remote || job.remote === filters.remote) &&
      (!filters.withSalary || job.salary !== undefined) &&
      (!text ||
        plain(
          [job.company, job.title, job.notes, ...job.stack].join("\n"),
        ).includes(text)),
  );
}

export function techsOf(jobs: TrackedJob[]): string[] {
  return [...new Set(jobs.flatMap((job) => job.stack))].sort((a, b) =>
    a.localeCompare(b),
  );
}

const DAY = 86_400_000;
const FOLLOW_UP = 10;

export function daysWaiting(job: TrackedJob, now: number): number | undefined {
  if (job.status !== "applied" && job.status !== "interview") return undefined;
  const days = Math.floor((now - Date.parse(job.statusAt ?? "")) / DAY);
  return Number.isNaN(days) ? undefined : Math.max(days, 0);
}

export function isStale(job: TrackedJob, now: number): boolean {
  return (daysWaiting(job, now) ?? 0) >= FOLLOW_UP;
}

export const ORDERS = ["recent", "score", "waiting"] as const;
export type Order = (typeof ORDERS)[number];

export function sortJobs(
  jobs: TrackedJob[],
  by: Order,
  score: (job: TrackedJob) => number,
): TrackedJob[] {
  if (by === "recent") return jobs;
  const since = (job: TrackedJob) => job.statusAt ?? "9";
  return jobs.toSorted((a, b) =>
    by === "score" ? score(b) - score(a) : since(a).localeCompare(since(b)),
  );
}
