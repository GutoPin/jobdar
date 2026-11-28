import type { JobPost } from "../lib/model";
import { extractLocation } from "./location";
import { extractRemote } from "./remote";
import { extractSalary } from "./salary";
import { extractStack } from "./stack";
import { extractVisa } from "./visa";

/** What only the page knows: where the post is and when it was read. */
export interface JobSource {
  url: string;
  source: string;
  company?: string;
  title?: string;
  /** ISO date, passed in so the function stays pure */
  capturedAt: string;
}

/** Stable id for a post: a 53-bit hash (cyrb53) of its url and title. */
export function jobId(url: string, title = ""): string {
  let h1 = 0xdeadbeef;
  let h2 = 0x41c6ce57;
  for (const char of `${url}\n${title}`) {
    const code = char.codePointAt(0) ?? 0;
    h1 = Math.imul(h1 ^ code, 2654435761);
    h2 = Math.imul(h2 ^ code, 1597334677);
  }
  h1 =
    Math.imul(h1 ^ (h1 >>> 16), 2246822507) ^
    Math.imul(h2 ^ (h2 >>> 13), 3266489909);
  h2 =
    Math.imul(h2 ^ (h2 >>> 16), 2246822507) ^
    Math.imul(h1 ^ (h1 >>> 13), 3266489909);
  const hash = 4294967296 * (2097151 & h2) + (h1 >>> 0);
  return hash.toString(16).padStart(14, "0");
}

/** Text of a job post, plus what the page knows about it, to a JobPost. */
export function extractJob(text: string, from: JobSource): JobPost {
  const remote = extractRemote(text);
  const salary = extractSalary(text);
  const visa = extractVisa(text);
  // GitLab's own posts say "GitLab" in every paragraph: that is not its stack
  const company = from.company?.toLowerCase();
  return {
    ...from,
    id: jobId(from.url, from.title),
    stack: extractStack(text).filter((name) => name.toLowerCase() !== company),
    remote,
    ...extractLocation(text, remote),
    ...(salary && { salary }),
    ...(visa !== undefined && { visa }),
  };
}
