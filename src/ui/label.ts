import type { JobPost } from "../lib/model";
import { t } from "../lib/strings";
import { CAP, type Fit, type Match, type Reason } from "../match/score";

/** open: good news for the candidate. closed: the opposite. */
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
  /** which of the parts above the AI filled in */
  ai: { mode: boolean; where: boolean; salary: boolean };
}

const SHOWN = 6;
const byAi = (job: JobPost, field: string) =>
  job.fromAi?.includes(field) ?? false;

/** The short texts of the label. Empty string where the post says nothing. */
export function labelParts(job: JobPost): LabelParts {
  const places = job.locations.map(t.place).join(", ");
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
    ai: {
      mode: byAi(job, "remote"),
      where: byAi(job, "locations"),
      salary: byAi(job, "salary"),
    },
  };
}

export interface MatchParts {
  score: number;
  tone?: Tone;
  reasons: { text: string; tone?: Tone; hint?: string }[];
}

const GOOD = 70;
const TONE: Record<Fit, Tone | undefined> = {
  yes: "open",
  no: "closed",
  unknown: undefined,
};
type Words = MatchParts["reasons"][number];

/** A text with its tone; no `tone` key at all when there is none. */
const toned = (text: string, tone: Tone | undefined): Words =>
  tone ? { text, tone } : { text };

function words(reason: Reason, country: string): Words {
  switch (reason.about) {
    case "stack": {
      const { matched, of } = reason;
      if (of === 0) return { text: t.reason.noStack };
      // half or more of what the post names is good news; none of it is bad
      const tone =
        matched === 0 ? "closed" : matched * 2 >= of ? "open" : undefined;
      return {
        ...toned(t.reason.stack(matched, of), tone),
        hint: t.reason.stackHint(matched, of),
      };
    }
    case "remote":
      return toned(t.reason.remote[reason.remote], TONE[reason.fit]);
    case "location":
      if (reason.fit === "unknown") return { text: t.reason.noPlace };
      return reason.fit === "yes"
        ? toned(t.reason.accepts(t.place(country)), "open")
        : toned(
            t.reason.rejects(reason.latam ? t.reason.latam : t.place(country)),
            "closed",
          );
    case "salary":
      if (reason.fit === "unknown") {
        if (reason.converted) {
          return { text: t.reason.paysClose, hint: t.reason.convertedHint };
        }
        return {
          text: reason.stated ? t.reason.otherSalary : t.reason.noSalary,
        };
      }
      return {
        ...toned(
          reason.fit === "yes" ? t.reason.pays : t.reason.paysLess,
          TONE[reason.fit],
        ),
        ...(reason.converted && { hint: t.reason.convertedHint }),
      };
    case "timezone":
      return toned(t.reason.hours(reason.hours), TONE[reason.fit]);
  }
}

/** The score of a post and its reasons, in words. */
export function matchParts(match: Match, country: string): MatchParts {
  const { score } = match;
  const tone: Tone | undefined =
    score >= GOOD ? "open" : score <= CAP ? "closed" : undefined;
  return {
    score,
    ...(tone && { tone }),
    reasons: match.reasons.map((reason) => words(reason, country)),
  };
}

/** Every field of a post as a name and a value, for the detail view. */
export function detailRows(
  job: JobPost,
  match?: MatchParts,
): [name: string, value: string][] {
  const { salary } = job;
  const yesNo = (value: boolean | "unknown" | undefined) =>
    value === true ? t.yes : value === false ? t.no : "";
  // a value the AI filled in says so; an empty one has nothing to mark
  const from = (field: string, value: string) =>
    value && byAi(job, field) ? `${value} ${t.ai.tag}` : value;
  const rows: [string, string][] = [
    [t.fields.remote, from("remote", t.remote[job.remote])],
    [
      t.fields.locations,
      from("locations", job.locations.map(t.place).join(", ")),
    ],
    [t.fields.timezone, from("locations", job.timezone ?? "")],
    [t.fields.acceptsLatam, from("locations", yesNo(job.acceptsLatam))],
    [
      t.fields.salary,
      from(
        "salary",
        salary
          ? `${salary.raw} (${salary.currency}, ${t.period[salary.period]})`
          : "",
      ),
    ],
    [t.fields.visa, yesNo(job.visa)],
    [t.fields.stack, job.stack.join(", ")],
  ];
  if (match) {
    const reasons = match.reasons.map(({ text }) => text);
    rows.unshift([t.score, [t.scoreOf(match.score), ...reasons].join(" · ")]);
  }
  return rows.map(([name, value]) => [name, value || t.notStated]);
}
