import { blockText, clean, withHeader } from "./text";
import type { SiteAdapter } from "./types";

const JOB = /^\/[^/]+\/[0-9a-f]{8}-[0-9a-f-]{27}\/?$/;

// ashby's class names change every release
export const ashby: SiteAdapter = {
  source: "ashby",
  host: "jobs.ashbyhq.com",
  dynamic: true,

  matches(url) {
    return url.hostname === this.host && JOB.test(url.pathname);
  },

  posts(doc, url) {
    const element = doc.querySelector(".ashby-job-posting-description");
    const title = clean(
      doc.querySelector(".ashby-job-posting-heading")?.textContent,
    );
    if (!element || !title) return [];

    const company = clean(doc.title.split(" @ ").slice(1).pop());
    const details = [
      ...doc.querySelectorAll(".ashby-job-posting-left-pane > div"),
    ].map((detail) => blockText(detail).split("\n").slice(1).join(", "));
    return [
      {
        element,
        text: withHeader([company, title, ...details], blockText(element)),
        url: url.origin + url.pathname.replace(/\/$/, ""),
        company,
        title,
      },
    ];
  },
};
