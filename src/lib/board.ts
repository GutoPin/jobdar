import type { Remote, Status, TrackedJob } from "./model";

/** The columns of the board, in the order a job search moves through them. */
export const STATUSES: Status[] = [
  "saved",
  "applied",
  "interview",
  "offer",
  "rejected",
];

export interface Filters {
  text: string;
  /** a canonical technology name, or "" for any */
  tech: string;
  remote: Remote | "";
  /** only posts that state a salary */
  withSalary: boolean;
}

export const NO_FILTERS: Filters = {
  text: "",
  tech: "",
  remote: "",
  withSalary: false,
};

/** Lower case and without accents, so "reunion" finds "Reunión". */
const plain = (text: string) =>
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

/** Every technology in the saved posts, once, in alphabetical order. */
export function techsOf(jobs: TrackedJob[]): string[] {
  return [...new Set(jobs.flatMap((job) => job.stack))].sort((a, b) =>
    a.localeCompare(b),
  );
}
