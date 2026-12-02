import { describe, expect, it } from "vitest";
import {
  daysWaiting,
  type Filters,
  filterJobs,
  isStale,
  NO_FILTERS,
  sortJobs,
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

describe("daysWaiting", () => {
  const now = Date.parse("2026-12-02T12:00:00.000Z");
  const at = (status: TrackedJob["status"], statusAt?: string) =>
    job("x", { status, ...(statusAt && { statusAt }) });

  it("counts whole days since the post was moved", () => {
    expect(daysWaiting(at("applied", "2026-12-02T09:00:00.000Z"), now)).toBe(0);
    expect(daysWaiting(at("interview", "2026-11-30T09:00:00.000Z"), now)).toBe(
      2,
    );
  });

  it("says nothing where no answer is expected, or the date is unknown", () => {
    expect(daysWaiting(at("saved", "2026-11-01"), now)).toBeUndefined();
    expect(daysWaiting(at("rejected", "2026-11-01"), now)).toBeUndefined();
    expect(daysWaiting(at("applied"), now)).toBeUndefined();
    expect(daysWaiting(at("applied", "not a date"), now)).toBeUndefined();
  });

  it("asks for a follow-up after ten days", () => {
    expect(isStale(at("applied", "2026-11-23T09:00:00.000Z"), now)).toBe(false);
    expect(isStale(at("applied", "2026-11-22T09:00:00.000Z"), now)).toBe(true);
  });
});

describe("sortJobs", () => {
  const list = [
    job("a", { status: "applied", statusAt: "2026-11-30" }),
    job("b", { status: "applied", statusAt: "2026-11-10" }),
    job("c"),
  ];
  const scores: Record<string, number> = { a: 20, b: 50, c: 90 };
  const order = (by: Parameters<typeof sortJobs>[1]) =>
    sortJobs(list, by, (j) => scores[j.id] ?? 0).map((j) => j.id);

  it("keeps the order, or goes by score or by waiting time", () => {
    expect(order("recent")).toEqual(["a", "b", "c"]);
    expect(order("score")).toEqual(["c", "b", "a"]);
    expect(order("waiting")).toEqual(["b", "a", "c"]);
  });
});
