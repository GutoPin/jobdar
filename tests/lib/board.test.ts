import { describe, expect, it } from "vitest";
import {
  type Filters,
  filterJobs,
  NO_FILTERS,
  techsOf,
} from "../../src/lib/board";
import type { TrackedJob } from "../../src/lib/model";

const job = (id: string, over: Partial<TrackedJob> = {}): TrackedJob => ({
  id,
  url: `https://example.com/${id}`,
  source: "hackernews",
  stack: [],
  remote: "unknown",
  locations: [],
  capturedAt: "2026-11-01T10:00:00.000Z",
  status: "saved",
  updatedAt: "2026-11-01T10:00:00.000Z",
  ...over,
});

const jobs = [
  job("a", {
    company: "Acme",
    title: "Backend Engineer",
    stack: ["Go", "SQL"],
    remote: "remote",
  }),
  job("b", {
    company: "Globex",
    stack: ["React"],
    remote: "onsite",
    notes: "Reunión el viernes",
    salary: { min: 50, currency: "USD", period: "hour", raw: "$50/h" },
  }),
  job("c", { title: "Diseñador", stack: ["Figma", "React"], remote: "remote" }),
];

const ids = (filters: Partial<Filters>) =>
  filterJobs(jobs, { ...NO_FILTERS, ...filters }).map((j) => j.id);

describe("filterJobs", () => {
  it("keeps everything when no filter is set", () => {
    expect(ids({})).toEqual(["a", "b", "c"]);
  });

  it("searches company, title, notes and stack, whatever the case or accents", () => {
    expect(ids({ text: "acme" })).toEqual(["a"]);
    expect(ids({ text: "ENGINEER" })).toEqual(["a"]);
    expect(ids({ text: "reunion" })).toEqual(["b"]);
    expect(ids({ text: "figma" })).toEqual(["c"]);
    expect(ids({ text: "  " })).toEqual(["a", "b", "c"]);
    expect(ids({ text: "nothing like this" })).toEqual([]);
  });

  it("filters by one technology", () => {
    expect(ids({ tech: "React" })).toEqual(["b", "c"]);
  });

  it("filters by work mode", () => {
    expect(ids({ remote: "remote" })).toEqual(["a", "c"]);
  });

  it("filters by whether the post states a salary", () => {
    expect(ids({ withSalary: true })).toEqual(["b"]);
  });

  it("applies all the filters at once", () => {
    expect(ids({ tech: "React", remote: "remote" })).toEqual(["c"]);
    expect(ids({ tech: "React", remote: "remote", withSalary: true })).toEqual(
      [],
    );
  });
});

describe("techsOf", () => {
  it("lists each technology once, in alphabetical order", () => {
    expect(techsOf(jobs)).toEqual(["Figma", "Go", "React", "SQL"]);
  });
});
