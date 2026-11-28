// @vitest-environment jsdom
import { describe, expect, it } from "vitest";
import { ashby } from "../../src/adapters/ashby";
import { generic } from "../../src/adapters/generic";
import { greenhouse } from "../../src/adapters/greenhouse";
import { lever } from "../../src/adapters/lever";
import type { SiteAdapter } from "../../src/adapters/types";
import { extractJob } from "../../src/extract";
import ashbyPage from "../fixtures/ashby/job.html?raw";
import greenhousePage from "../fixtures/greenhouse/job.html?raw";
import leverPage from "../fixtures/lever/job.html?raw";
import { ASHBY, GREENHOUSE, LEVER, type SiteFixture } from "../fixtures/sites";

const parse = (html: string) =>
  new DOMParser().parseFromString(html, "text/html");
const SITES: [string, SiteAdapter, string, SiteFixture, string][] = [
  // inside the description's own HTML: see the adapter for why
  [
    "greenhouse",
    greenhouse,
    greenhousePage,
    GREENHOUSE,
    ".job__description > div:first-child > p:first-child",
  ],
  ["lever", lever, leverPage, LEVER, '[data-qa="job-description"]'],
  ["ashby", ashby, ashbyPage, ASHBY, ".ashby-job-posting-description"],
];

function check(text: string, { expected, notInDictionary = [] }: SiteFixture) {
  const job = extractJob(text, {
    url: "https://example.com/1",
    source: "test",
    capturedAt: "2026-11-28T12:00:00.000Z",
  });
  expect(job.stack).toEqual(
    expected.stack.filter((name) => !notInDictionary.includes(name)),
  );
  expect(job.salary).toEqual(expected.salary);
  expect(job.remote).toBe(expected.remote);
  expect(job.locations).toEqual(expected.locations);
  expect(job.timezone).toBe(expected.timezone);
  expect(job.visa).toBe(expected.visa);
  expect(job.acceptsLatam).toBe(expected.acceptsLatam);
}

describe.each(SITES)("%s adapter", (_name, adapter, page, fixture, anchor) => {
  const doc = parse(page);
  // a visitor rarely arrives with a clean address
  const url = new URL(`${fixture.url}?utm_source=newsletter#top`);

  it("accepts a job page", () => {
    expect(adapter.host).toBe(url.hostname);
    expect(adapter.matches(url, doc)).toBe(true);
  });

  it("rejects the company's list of jobs and the application form", () => {
    const board = fixture.url.split("/").slice(0, 4).join("/");
    expect(adapter.matches(new URL(board), doc)).toBe(false);
    expect(adapter.matches(new URL(`${fixture.url}/apply`), doc)).toBe(
      adapter === greenhouse,
    );
    expect(adapter.matches(new URL(`${fixture.url}/application`), doc)).toBe(
      adapter === greenhouse,
    );
  });

  it("finds the one post of the page, with its own clean link", () => {
    const posts = adapter.posts(doc, url);
    expect(posts).toHaveLength(1);
    expect(posts[0]).toMatchObject({
      url: fixture.url,
      company: fixture.company,
      title: fixture.title,
    });
    expect(posts[0]?.element).toBe(doc.querySelector(anchor));
  });

  it("starts the text with the page's own fields", () => {
    const [post] = adapter.posts(doc, url);
    expect(post?.text.split("\n")[0]).toBe(fixture.firstLine);
  });

  it("extracts what a reader finds in the post", () => {
    const [post] = adapter.posts(doc, url);
    check(post?.text ?? "", fixture);
  });

  it("points at the same place once its own label is there", () => {
    const labelled = parse(page);
    const [before] = adapter.posts(labelled, url);
    const label = labelled.createElement("div");
    label.setAttribute("data-jobdar", "1");
    before?.element.before(label);
    // otherwise the next look at the page would move the label, for ever
    expect(adapter.posts(labelled, url)[0]?.element).toBe(before?.element);
    expect(adapter.posts(labelled, url)[0]?.text).toBe(before?.text);
  });

  it("finds nothing on a page that has not drawn the post yet", () => {
    expect(adapter.posts(parse("<div id=root></div>"), url)).toEqual([]);
  });
});

describe("greenhouse adapter", () => {
  it("leaves the application form out of the text", () => {
    const [post] = greenhouse.posts(
      parse(greenhousePage),
      new URL(GREENHOUSE.url),
    );
    // the form lists every country in its phone field
    expect(parse(greenhousePage).body.textContent).toContain("Afghanistan");
    expect(post?.text).not.toContain("Afghanistan");
    expect(post?.text).not.toContain("First Name");
  });
});

describe("generic reader", () => {
  it("uses what the page tells search engines when the site's markup changed", () => {
    // the same Lever page after an imagined redesign: no class is where it was
    const doc = parse(
      leverPage
        .replaceAll("posting-", "p0sting-")
        .replaceAll("data-qa", "data-x"),
    );
    const url = new URL(LEVER.url);
    expect(lever.posts(doc, url)).toEqual([]);

    const [post] = generic.posts(doc, url);
    expect(post).toMatchObject({
      url: LEVER.url,
      company: LEVER.company,
      title: LEVER.title,
    });
    expect(post?.text.split("\n")[0]).toBe(`${LEVER.company} | ${LEVER.title}`);
    expect(post?.text).not.toContain("cookies");
    // without the page's fields it knows less, but nothing it says is wrong
    const job = extractJob(post?.text ?? "", {
      url: LEVER.url,
      source: "lever",
      capturedAt: "2026-11-28T12:00:00.000Z",
    });
    expect(job.salary).toEqual(LEVER.expected.salary);
    expect(job.stack).toEqual(
      LEVER.expected.stack.filter(
        (name) => !LEVER.notInDictionary?.includes(name),
      ),
    );
    expect(job.remote).toBe("remote");
  });

  it("reads the main content when the page has no such data", () => {
    const doc = parse(greenhousePage.replaceAll("job__", "j0b__"));
    const url = new URL(`${GREENHOUSE.url}?gh_src=x`);
    expect(greenhouse.posts(doc, url)).toEqual([]);

    const [post] = generic.posts(doc, url);
    expect(post).toMatchObject({
      url: GREENHOUSE.url,
      title: GREENHOUSE.title,
    });
    expect(post?.element).toBe(doc.querySelector("h1"));
    expect(post?.text).toContain("Rust-first team");
    expect(post?.text).not.toContain("Afghanistan");
  });

  it("points at the same place once its own label is there, heading or not", () => {
    for (const html of [
      "<main><h1>Engineer</h1><p>Remote (US). We use Go.</p></main>",
      "<main><p>Remote (US). We use Go.</p></main>",
    ]) {
      const doc = parse(html);
      const url = new URL("https://jobs.lever.co/acme/1");
      const [before] = generic.posts(doc, url);
      const label = doc.createElement("div");
      label.setAttribute("data-jobdar", "1");
      before?.element.before(label);
      expect(generic.posts(doc, url)[0]?.element).toBe(before?.element);
    }
  });

  it("finds nothing on an empty page", () => {
    expect(
      generic.posts(parse("<div id=root></div>"), new URL(ASHBY.url)),
    ).toEqual([]);
  });
});
