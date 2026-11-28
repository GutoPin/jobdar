import { blockText, clean, withHeader } from "./text";
import type { SiteAdapter } from "./types";

// /company/<uuid> is the post; /company/<uuid>/application is the form
const JOB = /^\/[^/]+\/[0-9a-f]{8}-[0-9a-f-]{27}\/?$/;

/**
 * Job pages hosted by Ashby. Its class names are generated and change with
 * each release ("_title_dea4p_33"), so only the stable "ashby-..." ones are
 * used.
 */
export const ashby: SiteAdapter = {
  source: "ashby",
  host: "jobs.ashbyhq.com",
  // the page arrives empty and JavaScript draws it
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

    // the tab reads "<title> @ <company>"
    const company = clean(doc.title.split(" @ ").slice(1).pop());
    // each detail is a heading and its value: Location, Employment Type...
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
