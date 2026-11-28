import type { JobPost } from "../lib/model";
import { t } from "../lib/strings";

/** open: Latin America can apply, or visa offered. closed: the opposite. */
export type Tone = "open" | "closed";

export interface LabelParts {
  mode: string;
  where: string;
  whereTone?: Tone;
  timezone: string;
  salary: string;
  visa: string;
  visaTone?: Tone;
  stack: string;
  /** technologies that did not fit in `stack` */
  more: number;
}

const SHOWN = 6;

/** A comment with none of these is not a job post and gets no label. */
export function hasSignal(job: JobPost): boolean {
  return (
    job.stack.length > 0 ||
    job.locations.length > 0 ||
    job.remote !== "unknown" ||
    job.salary !== undefined ||
    job.timezone !== undefined ||
    job.visa !== undefined
  );
}

/** The short texts of the label. Empty string where the post says nothing. */
export function labelParts(job: JobPost): LabelParts {
  const places = job.locations.join(", ");
  const closed = job.acceptsLatam === false;
  return {
    mode: t.remote[job.remote],
    // an office has an address; a remote role has a limit
    where: closed && job.remote === "remote" ? t.only(places) : places,
    whereTone:
      job.acceptsLatam === true ? "open" : closed ? "closed" : undefined,
    timezone: job.timezone ?? "",
    salary: job.salary?.raw ?? "",
    visa: job.visa === undefined ? "" : job.visa ? t.visa : t.noVisa,
    visaTone: job.visa === undefined ? undefined : job.visa ? "open" : "closed",
    stack: job.stack.slice(0, SHOWN).join(", "),
    more: Math.max(0, job.stack.length - SHOWN),
  };
}

/** Every field of a post as a name and a value, for the detail view. */
export function detailRows(job: JobPost): [name: string, value: string][] {
  const { salary } = job;
  const yesNo = (value: boolean | "unknown" | undefined) =>
    value === true ? t.yes : value === false ? t.no : "";
  const rows: [string, string][] = [
    [t.fields.remote, t.remote[job.remote]],
    [t.fields.locations, job.locations.join(", ")],
    [t.fields.timezone, job.timezone ?? ""],
    [t.fields.acceptsLatam, yesNo(job.acceptsLatam)],
    [
      t.fields.salary,
      salary
        ? `${salary.raw} (${salary.currency}, ${t.period[salary.period]})`
        : "",
    ],
    [t.fields.visa, yesNo(job.visa)],
    [t.fields.stack, job.stack.join(", ")],
  ];
  return rows.map(([name, value]) => [name, value || t.notStated]);
}
