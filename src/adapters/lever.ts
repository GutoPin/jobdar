import { blockText, clean, withHeader } from "./text";
import type { SiteAdapter } from "./types";

// /company/<uuid> is the post; /company/<uuid>/apply is the form
const JOB = /^\/[^/]+\/[0-9a-f]{8}-[0-9a-f-]{27}\/?$/;

/** Job pages hosted by Lever. Plain pages: every click loads a new one. */
export const lever: SiteAdapter = {
  source: "lever",
  host: "jobs.lever.co",

  matches(url) {
    return url.hostname === this.host && JOB.test(url.pathname);
  },

  posts(doc, url) {
    const title = clean(doc.querySelector(".posting-headline h2")?.textContent);
    const sections = [
      ...doc.querySelectorAll(".section.page-centered:not(.posting-header)"),
    ];
    const [element] = sections;
    if (!title || !element) return [];

    // the tab reads "<company> - <title>"
    const company = clean(doc.title.split(" - ")[0]);
    // location, team, commitment and workplace type, each ending in " /"
    const categories = [
      ...doc.querySelectorAll(".posting-categories .posting-category"),
    ].map((category) => category.textContent?.replace(/\/\s*$/, ""));
    return [
      {
        element,
        text: withHeader(
          [company, title, ...categories],
          sections.map(blockText).join("\n"),
        ),
        url: url.origin + url.pathname.replace(/\/$/, ""),
        company,
        title,
      },
    ];
  },
};
