import { blockText, clean, NOT_LABEL, withHeader } from "./text";
import type { FoundPost } from "./types";

const text = (value: unknown) =>
  typeof value === "string" ? clean(value) : undefined;

/** The schema.org JobPosting a page publishes for search engines, if any. */
function jobPosting(doc: Document): Record<string, unknown> | undefined {
  for (const script of doc.querySelectorAll(
    'script[type="application/ld+json"]',
  )) {
    try {
      const data = JSON.parse(script.textContent ?? "");
      const found = [data, ...(data?.["@graph"] ?? [])]
        .flat()
        .find((item) => item?.["@type"] === "JobPosting");
      if (found) return found;
    } catch {
      // not valid JSON: some other script's business
    }
  }
}

/**
 * Reads a job page without knowing the site. It is the fallback for when a
 * site changes its markup and its adapter finds nothing: the label says less,
 * but it is still there.
 */
export const generic = {
  posts(doc: Document, url: URL): FoundPost[] {
    const link = url.origin + url.pathname.replace(/\/$/, "");
    const heading = doc.querySelector("h1");
    const main = doc.querySelector("main, [role=main], article") ?? doc.body;
    const element = heading ?? main?.querySelector(`:scope > ${NOT_LABEL}`);
    if (!main || !element) return [];

    const posting = jobPosting(doc);
    const described = posting && text(posting.description);
    if (posting && described) {
      // written for search engines: no menus, cookie banners or forms in it
      const body = blockText(
        new DOMParser().parseFromString(described, "text/html").body,
      );
      const title = text(posting.title) ?? clean(heading?.textContent);
      const company = text(
        (posting.hiringOrganization as { name?: unknown } | undefined)?.name,
      );
      return [
        {
          element,
          text: withHeader([company, title], body),
          url: link,
          ...(company && { company }),
          ...(title && { title }),
        },
      ];
    }

    const body = blockText(main);
    if (!body) return [];
    const title = clean(heading?.textContent) ?? clean(doc.title);
    return [
      {
        element,
        text: withHeader([title], body),
        url: link,
        ...(title && { title }),
      },
    ];
  },
};
