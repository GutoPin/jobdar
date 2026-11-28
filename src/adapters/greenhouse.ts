import { blockText, clean, NOT_LABEL, withHeader } from "./text";
import type { SiteAdapter } from "./types";

const JOB = /^\/([^/]+)\/jobs\/\d+/;

/** Job boards hosted by Greenhouse. Old boards.greenhouse.io links redirect here. */
export const greenhouse: SiteAdapter = {
  source: "greenhouse",
  host: "job-boards.greenhouse.io",
  // the board is one app: opening a job from the list loads no new page
  dynamic: true,

  matches(url) {
    return url.hostname === this.host && JOB.test(url.pathname);
  },

  posts(doc, url) {
    const [path, board] = JOB.exec(url.pathname) ?? [];
    // the description only: the form below it lists every country
    const description = doc.querySelector(".job__description");
    const title = clean(doc.querySelector(".job__title h1")?.textContent);
    if (!path || !description || !title) return [];
    // The label goes inside the first block of the description's own HTML.
    // The page is drawn twice, by the server and again by React, which checks
    // every node against what it expected and throws the whole page away if
    // one is new. That block it takes as it comes, without looking inside.
    const element =
      description.querySelector(`:scope > div > ${NOT_LABEL}`) ?? description;

    // the tab reads "Job Application for <title> at <company>"
    const company = clean(doc.title.split(" at ").slice(1).pop()) ?? board;
    const location = doc.querySelector(".job__location")?.textContent;
    return [
      {
        element,
        text: withHeader([company, title, location], blockText(description)),
        url: url.origin + path,
        company,
        title,
      },
    ];
  },
};
