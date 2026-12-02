import { describe, expect, it } from "vitest";
import { fromJson, toCsv, toJson } from "../../src/lib/export";
import type { TrackedJob } from "../../src/lib/model";

const job = (over: Partial<TrackedJob> = {}): TrackedJob => ({
  id: "a",
  url: "https://news.ycombinator.com/item?id=1",
  source: "hackernews",
  company: "Acme",
  title: "Engineer",
  stack: ["Go", "Rust"],
  salary: {
    min: 120000,
    max: 150000,
    currency: "USD",
    period: "year",
    raw: "$120k–$150k",
  },
  remote: "remote",
  locations: ["US", "Canada"],
  timezone: "EST",
  visa: false,
  acceptsLatam: false,
  capturedAt: "2026-11-01T10:00:00.000Z",
  status: "applied",
  notes: "Sent CV",
  updatedAt: "2026-11-02T10:00:00.000Z",
  ...over,
});

const rows = (csv: string) => csv.trimEnd().split("\r\n");

describe("toCsv", () => {
  it("writes a header and one line per job", () => {
    expect(rows(toCsv([job()]))).toEqual([
      "company,title,status,remote,locations,timezone,accepts_latam,visa,salary_min,salary_max,currency,period,salary_text,stack,from_ai,notes,url,source,captured_at,updated_at,status_at",
      'Acme,Engineer,applied,remote,"US, Canada",EST,false,false,120000,150000,USD,year,$120k–$150k,"Go, Rust",,Sent CV,https://news.ycombinator.com/item?id=1,hackernews,2026-11-01T10:00:00.000Z,2026-11-02T10:00:00.000Z,',
    ]);
  });

  it("leaves a cell empty when the job has no value for it", () => {
    const bare = job({
      company: undefined,
      title: undefined,
      salary: undefined,
      timezone: undefined,
      visa: undefined,
      notes: undefined,
      stack: [],
      locations: [],
      acceptsLatam: "unknown",
    });
    expect(rows(toCsv([bare]))[1]).toBe(
      ",,applied,remote,,,unknown,,,,,,,,,,https://news.ycombinator.com/item?id=1,hackernews,2026-11-01T10:00:00.000Z,2026-11-02T10:00:00.000Z,",
    );
  });

  it("quotes commas, quotes and line breaks", () => {
    const line = rows(
      toCsv([job({ company: 'Acme, "Inc"', notes: "one\ntwo" })]),
    )
      .slice(1)
      .join("\r\n");
    expect(line).toContain('"Acme, ""Inc"""');
    expect(line).toContain('"one\ntwo"');
  });

  it("disarms cells a spreadsheet would run as a formula", () => {
    for (const start of ["=", "+", "-", "@", "\t", "\r"]) {
      const company = `${start}HYPERLINK("https://evil.example")`;
      const cell = rows(toCsv([job({ company, notes: undefined })]))[1] ?? "";
      expect(cell.startsWith(`"'${start}`), JSON.stringify(start)).toBe(true);
    }
  });

  it("says which fields the AI filled in", () => {
    const [header = "", line = ""] = toCsv([
      job({ fromAi: ["salary", "locations"] }),
    ]).split("\r\n");
    expect(header.split(",")).toContain("from_ai");
    expect(line).toContain('"salary, locations"');
    expect(toCsv([job()]).split("\r\n")[1]).not.toContain("salary,");
  });

  it("gives only the header when there is nothing saved", () => {
    expect(rows(toCsv([]))).toHaveLength(1);
  });
});

describe("toJson", () => {
  it("gives back the same jobs when parsed", () => {
    const jobs = [job(), job({ id: "b", notes: undefined })];
    expect(JSON.parse(toJson(jobs))).toEqual(JSON.parse(JSON.stringify(jobs)));
  });
});

describe("fromJson", () => {
  it("reads back what toJson wrote", () => {
    const jobs = [job(), job({ id: "b", statusAt: "2026-11-02" })];
    expect(fromJson(toJson(jobs))).toEqual(jobs);
  });

  it("rejects the whole file when any of it is not a saved post", () => {
    expect(fromJson("not json")).toBeUndefined();
    expect(fromJson("{}")).toBeUndefined();
    expect(fromJson(JSON.stringify([job(), { id: "b" }]))).toBeUndefined();
    const evil = { ...job(), url: "javascript:alert(1)" };
    expect(fromJson(JSON.stringify([evil]))).toBeUndefined();
  });
});
