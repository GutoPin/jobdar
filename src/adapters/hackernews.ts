import type { FoundPost, SiteAdapter } from "./types";

const ROLE =
  /engineer|developer|designer|manager|scientist|architect|analyst|researcher|programmer|founder|founding|intern\b|lead\b|sre\b|devops|cto\b|head of|director|vp\b|recruiter|writer|consultant|administrator|specialist|tester|officer|sales|marketing|product|multiple (?:roles|positions)/i;
const LINK = /^(?:https?:\/\/|www\.)/i;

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

// "2026-11-02T16:01:37": utc with no zone, at times with a unix time after it
function postedAt(row: Element): string | undefined {
  const [stamp] =
    row.querySelector(".age")?.getAttribute("title")?.split(" ") ?? [];
  const time = Date.parse(`${stamp}Z`);
  return Number.isNaN(time) ? undefined : new Date(time).toISOString();
}

export const hackernews: SiteAdapter = {
  source: "hackernews",
  host: "news.ycombinator.com",

  matches(url, doc) {
    if (url.hostname !== this.host || url.pathname !== "/item") {
      return false;
    }
    // "who wants to be hired" has the same markup
    const title = doc.querySelector(".fatitem .titleline")?.textContent;
    return /who is hiring/i.test(title ?? "");
  },

  posts(doc) {
    const found: FoundPost[] = [];
    let rows: HTMLElement[] = [];
    for (const row of doc.querySelectorAll<HTMLElement>("tr.comtr")) {
      // indent 0 = top level
      const top = row.querySelector("td.ind")?.getAttribute("indent") === "0";
      // dead comments have no text
      const element = row.querySelector(".commtext");
      if (!top || !element || !row.id) {
        rows.push(row);
        continue;
      }
      rows = [row];
      const text = textOf(element).trim();
      const posted = postedAt(row);
      found.push({
        element,
        text,
        url: `https://news.ycombinator.com/item?id=${row.id}`,
        rows,
        ...(posted && { postedAt: posted }),
        ...parseHeader(text.split("\n", 1)[0] ?? ""),
      });
    }
    return found;
  },

  bar: (doc) => doc.querySelector("table.comment-tree"),
};
