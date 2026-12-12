import { describe, expect, it } from "vitest";
import { extractJob, jobId } from "../../src/extract";
import { POSTS } from "../fixtures/posts";

const texts = import.meta.glob<string>("../fixtures/posts/*.txt", {
  query: "?raw",
  import: "default",
  eager: true,
});

const from = {
  url: "https://news.ycombinator.com/item?id=1",
  source: "hackernews",
  company: "Acme",
  title: "Engineer",
  capturedAt: "2026-11-28T12:00:00.000Z",
};

describe("extractJob", () => {
  it("carries the page data through and adds what it extracts", () => {
    const job = extractJob(
      "Acme | Engineer | REMOTE (LATAM) | $120k–$150k | VISA\n\nTypeScript and Go.",
      from,
    );
    expect(job).toEqual({
      ...from,
      id: jobId(from.url),
      stack: ["TypeScript", "Go"],
      salary: {
        min: 120000,
        max: 150000,
        currency: "USD",
        period: "year",
        raw: "$120k–$150k",
      },
      remote: "remote",
      locations: ["LATAM"],
      visa: true,
      acceptsLatam: true,
    });
  });

  it("leaves out what the post does not say", () => {
    const job = extractJob("Acme is hiring.", from);
    expect(job.stack).toEqual([]);
    expect(job.remote).toBe("unknown");
    expect(job.acceptsLatam).toBe("unknown");
    expect(Object.keys(job)).not.toContain("salary");
    expect(Object.keys(job)).not.toContain("visa");
    expect(Object.keys(job)).not.toContain("timezone");
  });

  it("does not list the company itself in its own stack", () => {
    const job = extractJob(
      "Supabase | Engineer | Remote\n\nAbout Supabase: we build on Postgres and Go.",
      { ...from, company: "Supabase" },
    );
    expect(job.stack).toEqual(["PostgreSQL", "Go"]);
    expect(
      extractJob("We build on Supabase and Go.", { ...from, company: "Acme" })
        .stack,
    ).toEqual(["Supabase", "Go"]);
  });

  it("gives the same id to the same url and title, and only to them", () => {
    expect(jobId("https://a.example/1", "Engineer")).toBe(
      jobId("https://a.example/1", "Engineer"),
    );
    expect(jobId("https://a.example/1", "Engineer")).not.toBe(
      jobId("https://a.example/2", "Engineer"),
    );
    expect(jobId("https://a.example/1", "Engineer")).not.toBe(
      jobId("https://a.example/1", "Designer"),
    );
    expect(jobId("https://a.example/1")).toMatch(/^[0-9a-f]{14}$/);
  });

  it("keeps the id of a Hacker News post when its first line is edited", () => {
    const edited = { ...from, title: "Senior Engineer" };
    expect(extractJob("Acme | Senior Engineer", edited).id).toBe(
      extractJob("Acme | Engineer", from).id,
    );
  });

  it("still tells two titles at one address apart on other sites", () => {
    const page = { ...from, url: "https://acme.example/jobs", source: "lever" };
    expect(extractJob("Engineer", page).id).not.toBe(
      extractJob("Designer", { ...page, title: "Designer" }).id,
    );
    expect(extractJob("Engineer", page).id).toBe(jobId(page.url, page.title));
  });
});

describe("extractJob on real posts", () => {
  it("has at least ten fixtures, each with its text", () => {
    expect(POSTS.length).toBeGreaterThanOrEqual(10);
    expect(Object.keys(texts)).toHaveLength(POSTS.length);
  });

  it.each(POSTS)("$file", ({ file, expected, notInDictionary = [] }) => {
    const text = texts[`../fixtures/posts/${file}.txt`];
    expect(text).toBeTypeOf("string");
    const job = extractJob(text ?? "", from);

    expect(job.stack).toEqual(
      expected.stack.filter((name) => !notInDictionary.includes(name)),
    );
    expect(job.salary).toEqual(expected.salary);
    expect(job.remote).toBe(expected.remote);
    expect(job.locations).toEqual(expected.locations);
    expect(job.timezone).toBe(expected.timezone);
    expect(job.visa).toBe(expected.visa);
    expect(job.acceptsLatam).toBe(expected.acceptsLatam);
  });
});
