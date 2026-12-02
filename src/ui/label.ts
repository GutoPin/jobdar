import type { JobPost } from "../lib/model";
import { t } from "../lib/strings";
import { GOOD } from "../lib/thread";
import { CAP, type Fit, type Match, type Reason } from "../match/score";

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
  more: number;
  ai: { mode: boolean; where: boolean; salary: boolean };
}

const SHOWN = 6;
const byAi = (job: JobPost, field: string) =>
  job.fromAi?.includes(field) ?? false;

export function labelParts(job: JobPost): LabelParts {
  const places = job.locations.map(t.place).join(", ");
  const closed = job.acceptsLatam === false;
  return {
    mode: t.remote[job.remote],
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

const TONE: Record<Fit, Tone | undefined> = {
  yes: "open",
  no: "closed",
  unknown: undefined,
};
type Words = MatchParts["reasons"][number];

const toned = (text: string, tone: Tone | undefined): Words =>
  tone ? { text, tone } : { text };

function words(reason: Reason, country: string): Words {
  switch (reason.about) {
    case "stack": {
      const { matched, of } = reason;
      if (of === 0) return { text: t.reason.noStack };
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

export function detailRows(
  job: JobPost,
  match?: MatchParts,
): [name: string, value: string][] {
  const { salary } = job;
  const yesNo = (value: boolean | "unknown" | undefined) =>
    value === true ? t.yes : value === false ? t.no : "";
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
