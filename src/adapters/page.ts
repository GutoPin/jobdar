import { extractJob } from "../extract";
import type { JobPost } from "../lib/model";
import { generic, jobPosting } from "./generic";

export interface PageSource {
  url: string;
  html: string;
}

const TRACKING =
  /^(?:utm_.*|gh_src|lever-source.*|ref|referrer|source|src|fbclid|gclid)$/i;

// its rules forbid reading it
export const isLinkedIn = (host: string) => /(?:^|\.)linkedin\.com$/.test(host);

export function readPage(page: PageSource, now: string): JobPost | null {
  const url = new URL(page.url);
  if (!/^https?:$/.test(url.protocol) || isLinkedIn(url.hostname)) return null;

  const doc = new DOMParser().parseFromString(page.html, "text/html");
  const [post] = generic.posts(doc, url);
  if (!post) return null;

  url.hash = "";
  for (const name of [...url.searchParams.keys()]) {
    if (TRACKING.test(name)) url.searchParams.delete(name);
  }
  const { element: _, text, ...found } = post;
  const job = extractJob(text, {
    ...found,
    url: url.href,
    source: url.hostname.replace(/^www\./, ""),
    capturedAt: now,
  });
  const signs = [
    job.stack.length > 0,
    job.remote !== "unknown",
    job.salary !== undefined,
    job.locations.length > 0,
  ].filter(Boolean);
  return jobPosting(doc) || signs.length > 1 ? job : null;
}
