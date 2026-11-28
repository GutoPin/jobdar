import type { FoundPost, SiteAdapter } from "./types";

const ROLE =
  /engineer|developer|designer|manager|scientist|architect|analyst|researcher|programmer|founder|founding|intern\b|lead\b|sre\b|devops|cto\b|head of|director|vp\b|recruiter|writer|consultant|administrator|specialist|tester|officer|sales|marketing|product|multiple (?:roles|positions)/i;
const LINK = /^(?:https?:\/\/|www\.)/i;

/**
 * Posts in these threads start with "Company | Role | Location | ..." by
 * convention, in no fixed order after the company.
 */
export function parseHeader(line: string): {
  company?: string;
  title?: string;
} {
  if (!line.includes("|")) return { title: line.trim().slice(0, 80) };
  const [company, ...rest] = line
    .split("|")
    .map((field) => field.trim())
    .filter((field) => field && !LINK.test(field));
  const title = rest.find((field) => ROLE.test(field))?.slice(0, 120);
  return { ...(company && { company }), ...(title && { title }) };
}

/** Text of a comment, with a blank line where the page starts a paragraph. */
function textOf(node: Node): string {
  let text = "";
  for (const child of node.childNodes) {
    if (child.nodeType === 3) text += child.textContent ?? "";
    if (child.nodeType !== 1) continue;
    if ((child as Element).tagName === "P") text += "\n\n";
    text += textOf(child);
  }
  return text;
}

/** The monthly "Ask HN: Who is hiring?" threads on Hacker News. */
export const hackernews: SiteAdapter = {
  source: "hackernews",
  host: "news.ycombinator.com",

  matches(url, doc) {
    if (url.hostname !== this.host || url.pathname !== "/item") {
      return false;
    }
    // "Who wants to be hired?" shares host, markup and author, but its
    // comments are people looking for work, not job posts. And only a story
    // has a title line: on the page of a single comment the top-level rows
    // are replies.
    const title = doc.querySelector(".fatitem .titleline")?.textContent;
    return /who is hiring/i.test(title ?? "");
  },

  posts(doc) {
    const found: FoundPost[] = [];
    for (const row of doc.querySelectorAll("tr.comtr")) {
      // replies are indented; a job post is a top-level comment
      if (row.querySelector("td.ind")?.getAttribute("indent") !== "0") continue;
      // dead and deleted comments keep their row but have no text
      const element = row.querySelector(".commtext");
      if (!element || !row.id) continue;
      const text = textOf(element).trim();
      found.push({
        element,
        text,
        url: `https://news.ycombinator.com/item?id=${row.id}`,
        ...parseHeader(text.split("\n", 1)[0] ?? ""),
      });
    }
    return found;
  },
};
