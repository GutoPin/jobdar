import { extractLocation } from "../extract/location";
import { extractRemote } from "../extract/remote";
import { extractSalary } from "../extract/salary";
import type { JobPost, Remote } from "./model";
import type { AiAnswer } from "./schema";

/** Whether the AI may be used, and the user's own key for it. */
export interface AiSettings {
  enabled: boolean;
  apiKey: string;
}

/** Phrases shown to the model as the form to answer in. A test reads each one. */
export const EXAMPLES = {
  salary: [
    "$120,000 - $150,000 USD per year",
    "€4,500 EUR per month",
    "$60 - $80 USD per hour",
    "from $90,000 USD per year",
    "up to £70,000 GBP per year",
  ],
  remote: ["Remote", "Hybrid", "On-site"],
  location: [
    "US only",
    "US, Canada",
    "Europe",
    "LATAM",
    "Worldwide",
    "Americas, EST ±3h",
  ],
};

const MODE: Record<Remote, string> = {
  remote: "Remote",
  hybrid: "Hybrid",
  onsite: "On-site",
  unknown: "",
};

/** The questions the model can answer, as they are named in `fromAi`. */
export type AiField = "salary" | "remote" | "locations";
const FIELDS: AiField[] = ["salary", "remote", "locations"];

/** A question is open when the heuristics found no answer to it. */
const OPEN: Record<AiField, (job: JobPost) => boolean> = {
  salary: (job) => job.salary === undefined,
  remote: (job) => job.remote === "unknown",
  locations: (job) => job.locations.length === 0 && job.timezone === undefined,
};

/** The parts of a post that answer each question. */
function answerTo(field: AiField, job: JobPost): Partial<JobPost> {
  if (field === "salary") return job.salary ? { salary: job.salary } : {};
  if (field === "remote") return { remote: job.remote };
  const { locations, timezone, acceptsLatam } = job;
  return {
    locations,
    ...(timezone !== undefined && { timezone }),
    ...(acceptsLatam !== undefined && { acceptsLatam }),
  };
}

/** What the heuristics did not find in a post, and the model may. */
export function missing(job: JobPost): AiField[] {
  return FIELDS.filter((field) => OPEN[field](job));
}

/**
 * The post with the model's answer added. Only open questions are filled:
 * what the heuristics found stays. `fromAi` lists what changed; it is empty
 * when the model was asked and nothing it said could be used.
 */
export function fill(job: JobPost, answer: AiAnswer): JobPost {
  const salary = extractSalary(answer.salary ?? "");
  const remote = OPEN.remote(job)
    ? extractRemote(answer.remote ?? "")
    : job.remote;
  // The place is written as a field of a post's first line, next to the
  // mode: the form the location parser trusts, whatever the phrase.
  const header = ["Post", MODE[remote], answer.location]
    .filter(Boolean)
    .join(" | ");
  const read: JobPost = {
    ...job,
    remote,
    ...(salary && { salary }),
    ...extractLocation(header, remote),
  };
  return keepFilled(job, { ...read, fromAi: FIELDS });
}

/**
 * A post with its open questions answered from `stored`, for the questions
 * `stored.fromAi` names. This is what keeps the model's answers when the page
 * is read again: reading it finds only what the heuristics find.
 */
export function keepFilled(
  post: JobPost,
  stored: JobPost | undefined,
): JobPost {
  if (post.fromAi || !stored?.fromAi) return post;
  let next = post;
  const fromAi: AiField[] = [];
  for (const field of FIELDS) {
    if (!stored.fromAi.includes(field)) continue;
    if (!OPEN[field](post) || OPEN[field](stored)) continue;
    next = { ...next, ...answerTo(field, stored) };
    fromAi.push(field);
  }
  return { ...next, fromAi };
}
