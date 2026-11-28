import { describe, expect, it } from "vitest";
import type { JobPost } from "../../src/lib/model";
import { t } from "../../src/lib/strings";
import { detailRows, hasSignal, labelParts } from "../../src/ui/label";

const job = (over: Partial<JobPost> = {}): JobPost => ({
  id: "1",
  url: "https://example.com/1",
  source: "hackernews",
  stack: [],
  remote: "unknown",
  locations: [],
  acceptsLatam: "unknown",
  capturedAt: "2026-11-28T12:00:00.000Z",
  ...over,
});

describe("labelParts", () => {
  it("says who a remote role is closed to", () => {
    const parts = labelParts(
      job({
        remote: "remote",
        locations: ["US", "Canada"],
        acceptsLatam: false,
      }),
    );
    expect(parts.mode).toBe(t.remote.remote);
    expect(parts.where).toBe(t.only("US, Canada"));
    expect(parts.whereTone).toBe("closed");
  });

  it("marks a role that Latin America can apply to", () => {
    const parts = labelParts(
      job({ remote: "remote", locations: ["LATAM", "EU"], acceptsLatam: true }),
    );
    expect(parts.where).toBe("LATAM, EU");
    expect(parts.whereTone).toBe("open");
  });

  it("names the office of an on-site role as it is", () => {
    const parts = labelParts(
      job({ remote: "onsite", locations: ["Germany"], acceptsLatam: false }),
    );
    expect(parts.mode).toBe(t.remote.onsite);
    expect(parts.where).toBe("Germany");
  });

  it("leaves blank what the post does not say", () => {
    expect(labelParts(job())).toEqual({
      mode: "",
      where: "",
      timezone: "",
      salary: "",
      visa: "",
      stack: "",
      more: 0,
    });
  });

  it("shows the salary as the post wrote it", () => {
    const salary = {
      min: 120000,
      max: 150000,
      currency: "USD",
      period: "year",
      raw: "$120k–$150k",
    } as const;
    expect(labelParts(job({ salary })).salary).toBe("$120k–$150k");
  });

  it("shows the time zone next to the place", () => {
    const parts = labelParts(
      job({ locations: ["Worldwide"], timezone: "EST" }),
    );
    expect(parts.where).toBe("Worldwide");
    expect(parts.timezone).toBe("EST");
  });

  it("tells sponsorship from its refusal", () => {
    expect(labelParts(job({ visa: true }))).toMatchObject({
      visa: t.visa,
      visaTone: "open",
    });
    expect(labelParts(job({ visa: false }))).toMatchObject({
      visa: t.noVisa,
      visaTone: "closed",
    });
  });

  it("shows the first six technologies and counts the rest", () => {
    const stack = ["Go", "Rust", "AWS", "React", "SQL", "Git", "Vue", "Lua"];
    expect(labelParts(job({ stack }))).toMatchObject({
      stack: "Go, Rust, AWS, React, SQL, Git",
      more: 2,
    });
  });
});

describe("hasSignal", () => {
  it("is false for a comment that says nothing about a job", () => {
    expect(hasSignal(job())).toBe(false);
  });

  it.each([
    { stack: ["Go"] },
    { remote: "onsite" },
    { locations: ["US"] },
    { timezone: "EST" },
    { visa: false },
    {
      salary: { min: 1, currency: "USD", period: "hour", raw: "$1/h" },
    },
  ] as Partial<JobPost>[])("is true with %o", (over) => {
    expect(hasSignal(job(over))).toBe(true);
  });
});

describe("detailRows", () => {
  it("says so when the post does not state a field", () => {
    const rows = detailRows(job());
    expect(rows).toHaveLength(7);
    expect(rows.every(([, value]) => value === t.notStated)).toBe(true);
  });

  it("spells out every field the post states", () => {
    const rows = detailRows(
      job({
        remote: "remote",
        locations: ["US"],
        timezone: "EST",
        acceptsLatam: false,
        visa: true,
        stack: ["Go", "Rust"],
        salary: {
          min: 55,
          max: 75,
          currency: "USD",
          period: "hour",
          raw: "$55 - $75/hr",
        },
      }),
    );
    expect(Object.fromEntries(rows)).toEqual({
      [t.fields.remote]: t.remote.remote,
      [t.fields.locations]: "US",
      [t.fields.timezone]: "EST",
      [t.fields.acceptsLatam]: t.no,
      [t.fields.salary]: `$55 - $75/hr (USD, ${t.period.hour})`,
      [t.fields.visa]: t.yes,
      [t.fields.stack]: "Go, Rust",
    });
  });
});
