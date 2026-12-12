// @vitest-environment jsdom
import { describe, expect, it } from "vitest";
import { hackernews, parseHeader } from "../../src/adapters/hackernews";
import { extractJob } from "../../src/extract";
import page from "../fixtures/hackernews/who-is-hiring.html?raw";
import { POSTS } from "../fixtures/posts";

const texts = import.meta.glob<string>("../fixtures/posts/*.txt", {
  query: "?raw",
  import: "default",
  eager: true,
});

const parse = (html: string) =>
  new DOMParser().parseFromString(html, "text/html");
const thread = new URL("https://news.ycombinator.com/item?id=50338728");

describe("hackernews adapter: which pages", () => {
  it("accepts a Who is hiring thread", () => {
    expect(hackernews.matches(thread, parse(page))).toBe(true);
  });

  it("rejects Who wants to be hired, which looks the same", () => {
    const other = page.replaceAll("Who is hiring?", "Who wants to be hired?");
    expect(hackernews.matches(thread, parse(other))).toBe(false);
  });

  it("rejects the page of a single comment, whatever its text says", () => {
    const comment = parse(
      "<title>Who is hiring? We are, at Acme | Hacker News</title>" +
        '<table class="fatitem"><tr class="athing"><td class="default">' +
        '<span class="onstory">on: Ask HN: Who is hiring?</span>' +
        '<div class="commtext">Who is hiring? We are, at Acme</div></td></tr></table>',
    );
    expect(hackernews.matches(thread, comment)).toBe(false);
  });

  it("rejects other pages of the site and other sites", () => {
    const doc = parse(page);
    expect(
      hackernews.matches(new URL("https://news.ycombinator.com/news"), doc),
    ).toBe(false);
    expect(
      hackernews.matches(new URL("https://example.com/item?id=50338728"), doc),
    ).toBe(false);
  });
});

describe("hackernews adapter: posts", () => {
  const posts = hackernews.posts(
    parse(page),
    new URL("https://news.ycombinator.com/item?id=50338728"),
  );

  it("takes top-level comments only, skipping replies and dead comments", () => {
    expect(posts).toHaveLength(16);
    expect(posts.map((p) => p.text)).not.toContain(
      "Is this role open to contractors?",
    );
    expect(posts.at(-1)?.text).toBe(".");
  });

  it("links each post to its own comment", () => {
    expect(posts[0]?.url).toBe("https://news.ycombinator.com/item?id=90000001");
    expect(posts[1]?.url).toBe("https://news.ycombinator.com/item?id=90000003");
    expect(new Set(posts.map((p) => p.url)).size).toBe(posts.length);
  });

  it("reads when each post was written, as a time in UTC", () => {
    expect(posts[0]?.postedAt).toBe("2026-11-02T16:00:00.000Z");
    const read = (title: string) =>
      hackernews.posts(
        parse(
          page.replaceAll('title="2026-11-02T16:00:00"', `title="${title}"`),
        ),
        new URL("https://news.ycombinator.com/item?id=50338728"),
      )[0]?.postedAt;
    expect(read("2026-11-02T16:00:00 1793635200")).toBe(
      "2026-11-02T16:00:00.000Z",
    );
    expect(read("25 days ago")).toBeUndefined();
  });

  it("points at the comment text, where the label is inserted", () => {
    expect(posts[0]?.element.classList.contains("commtext")).toBe(true);
  });

  it("reads the same text as the plain-text fixtures", () => {
    for (const [index, { file }] of POSTS.entries()) {
      const expected = texts[`../fixtures/posts/${file}.txt`];
      expect(posts[index]?.text, file).toBe(expected?.trim());
    }
  });

  it("reads company and title from the first line", () => {
    expect(posts[0]).toMatchObject({
      company: "Plainstats",
      title: "DevOps Engineer",
    });
    expect(posts[3]).toMatchObject({
      company: "Loomwork (YC P25)",
      title: "Founding Engineer",
    });
  });

  it("extracts the same values from the page as from the text fixtures", () => {
    for (const [
      index,
      { file, expected, notInDictionary = [] },
    ] of POSTS.entries()) {
      const post = posts[index];
      expect(post, file).toBeDefined();
      if (!post) continue;
      const job = extractJob(post.text, {
        url: post.url,
        source: hackernews.source,
        capturedAt: "2026-11-28T12:00:00.000Z",
      });
      expect(job.stack, file).toEqual(
        expected.stack.filter((name) => !notInDictionary.includes(name)),
      );
      expect(job.salary, file).toEqual(expected.salary);
      expect(job.remote, file).toBe(expected.remote);
      expect(job.locations, file).toEqual(expected.locations);
      expect(job.timezone, file).toBe(expected.timezone);
      expect(job.visa, file).toBe(expected.visa);
      expect(job.acceptsLatam, file).toBe(expected.acceptsLatam);
    }
  });
});

describe("parseHeader", () => {
  it("takes the first field as the company and the first role as the title", () => {
    expect(parseHeader("Acme | Senior Engineer | Remote (US) | $150k")).toEqual(
      {
        company: "Acme",
        title: "Senior Engineer",
      },
    );
    expect(
      parseHeader("Acme | Remote | Full-time | Staff Backend Engineer"),
    ).toEqual({
      company: "Acme",
      title: "Staff Backend Engineer",
    });
  });

  it("gives no title when no field names a role", () => {
    expect(parseHeader("Acme | Chicago or Remote (US) | Full-time")).toEqual({
      company: "Acme",
    });
  });

  it("does not take a link for the company", () => {
    expect(parseHeader("https://example.com | Acme | Designer")).toEqual({
      company: "Acme",
      title: "Designer",
    });
  });

  it("does not take a field that starts with a link for the title", () => {
    expect(
      parseHeader(
        "Acme | Remote | https://acme.example Acme builds tools for developers",
      ),
    ).toEqual({ company: "Acme" });
  });

  it("uses the line as the title when it has no fields", () => {
    expect(parseHeader("Acme is hiring a backend developer in Lima")).toEqual({
      title: "Acme is hiring a backend developer in Lima",
    });
    expect(parseHeader("x".repeat(200)).title).toHaveLength(80);
  });
});

describe("hackernews adapter: rows", () => {
  it("gives each post its replies and no one else's", () => {
    const doc = parse(page);
    const posts = hackernews.posts(doc, thread);
    const rows = posts.flatMap((post) => post.rows ?? []);
    expect(new Set(rows).size).toBe(rows.length);
    for (const { element, rows: [first, ...replies] = [] } of posts) {
      expect(first?.contains(element)).toBe(true);
      for (const row of replies) {
        const top = row.querySelector("td.ind")?.getAttribute("indent") === "0";
        expect(top && row.querySelector(".commtext")).toBeFalsy();
      }
    }
    // dead comments go with the post above
    expect(rows).toHaveLength(doc.querySelectorAll("tr.comtr").length);
    expect(posts.filter((post) => (post.rows?.length ?? 0) > 1)).not.toEqual(
      [],
    );
  });
});
