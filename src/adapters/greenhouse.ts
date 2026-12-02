import { blockText, clean, NOT_LABEL, withHeader } from "./text";
import type { SiteAdapter } from "./types";

const JOB = /^\/([^/]+)\/jobs\/\d+/;

export const greenhouse: SiteAdapter = {
  source: "greenhouse",
  host: "job-boards.greenhouse.io",
  dynamic: true,

  matches(url) {
    return url.hostname === this.host && JOB.test(url.pathname);
  },

  posts(doc, url) {
    const [path, board] = JOB.exec(url.pathname) ?? [];
    const description = doc.querySelector(".job__description");
    const title = clean(doc.querySelector(".job__title h1")?.textContent);
    if (!path || !description || !title) return [];
    // inside the first block: next to it, react drops the whole page
    const element =
      description.querySelector(`:scope > div > ${NOT_LABEL}`) ?? description;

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
