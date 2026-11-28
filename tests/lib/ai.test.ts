import { describe, expect, it } from "vitest";
import { EXAMPLES, fill, keepFilled, missing } from "../../src/lib/ai";
import type { JobPost } from "../../src/lib/model";
import { type AiAnswer, AiAnswerSchema } from "../../src/lib/schema";

const job = (over: Partial<JobPost> = {}): JobPost => ({
  id: "1",
  url: "https://example.com/1",
  source: "hackernews",
  stack: ["Go"],
  remote: "unknown",
  locations: [],
  acceptsLatam: "unknown",
  capturedAt: "2026-11-28T12:00:00.000Z",
  ...over,
});

const salary = {
  min: 90000,
  max: 110000,
  currency: "EUR",
  period: "year",
  raw: "€90k–€110k",
} as const;

const complete = job({
  remote: "remote",
  locations: ["US"],
  acceptsLatam: false,
  salary,
});

const answer = (over: Partial<AiAnswer> = {}): AiAnswer => ({
  salary: null,
  remote: null,
  location: null,
  ...over,
});

describe("missing", () => {
  it("is empty for a post the heuristics read in full", () => {
    expect(missing(complete)).toEqual([]);
  });

  it("names what the heuristics did not find", () => {
    expect(missing(job())).toEqual(["salary", "remote", "locations"]);
    expect(missing({ ...complete, remote: "unknown" })).toEqual(["remote"]);
    const { salary: _, ...unpaid } = complete;
    expect(missing(unpaid)).toEqual(["salary"]);
  });

  it("takes a time zone as an answer to where", () => {
    expect(missing(job({ timezone: "EST ±3h" }))).not.toContain("locations");
  });

  it("does not ask about visa or stack", () => {
    // few posts mention a visa, and a stack outside the dictionary cannot be read back
    expect(missing({ ...complete, stack: [] })).toEqual([]);
  });
});

describe("the examples the model is shown", () => {
  it("are all phrases the parsers read", () => {
    for (const salary of EXAMPLES.salary) {
      expect(fill(job(), answer({ salary })).fromAi, salary).toEqual([
        "salary",
      ]);
    }
    for (const remote of EXAMPLES.remote) {
      expect(fill(job(), answer({ remote })).fromAi, remote).toEqual([
        "remote",
      ]);
    }
    for (const location of EXAMPLES.location) {
      expect(fill(job(), answer({ location })).fromAi, location).toEqual([
        "locations",
      ]);
    }
  });

  it("are read the same whatever the mode of the role", () => {
    for (const remote of ["remote", "hybrid", "onsite"] as const) {
      const filled = fill(job({ remote }), answer({ location: "US, Canada" }));
      expect(filled.locations, remote).toEqual(["US", "Canada"]);
      expect(filled.acceptsLatam, remote).toBe(false);
    }
  });
});

describe("fill", () => {
  it("reads the model's phrases with the same parsers a post is read with", () => {
    const filled = fill(
      job(),
      answer({
        salary: "$120,000 - $150,000 USD per year",
        remote: "Remote",
        location: "US only",
      }),
    );
    expect(filled.salary).toEqual({
      min: 120000,
      max: 150000,
      currency: "USD",
      period: "year",
      raw: "$120,000 - $150,000 USD per year",
    });
    expect(filled.remote).toBe("remote");
    expect(filled.locations).toEqual(["US"]);
    expect(filled.acceptsLatam).toBe(false);
    expect(filled.fromAi).toEqual(["salary", "remote", "locations"]);
  });

  it("fills blanks only: what the heuristics found stays", () => {
    const filled = fill(
      complete,
      answer({
        salary: "$10,000 USD per year",
        remote: "On-site",
        location: "Worldwide",
      }),
    );
    expect(filled).toEqual({ ...complete, fromAi: [] });
  });

  it("lists only what really changed", () => {
    const filled = fill(
      job({ remote: "hybrid" }),
      answer({ salary: "€4,500 EUR per month", remote: "Remote" }),
    );
    expect(filled.remote).toBe("hybrid");
    expect(filled.salary?.period).toBe("month");
    expect(filled.fromAi).toEqual(["salary"]);
  });

  it("drops a phrase the parsers cannot read", () => {
    const before = job();
    const filled = fill(
      before,
      answer({
        salary: "competitive, depending on experience",
        remote: "flexible",
        location: "our lovely office",
      }),
    );
    expect(filled).toEqual({ ...before, fromAi: [] });
  });

  it("marks a post as asked even when the model found nothing", () => {
    expect(fill(job(), answer()).fromAi).toEqual([]);
  });

  it("reads the place knowing the mode it has just filled in", () => {
    const filled = fill(job(), answer({ remote: "Remote", location: "LATAM" }));
    expect(filled.acceptsLatam).toBe(true);
    expect(filled.fromAi).toEqual(["remote", "locations"]);
  });

  it("does not change the post it was given", () => {
    const before = job();
    fill(before, answer({ remote: "Remote" }));
    expect(before).toEqual(job());
  });
});

describe("keepFilled", () => {
  const stored = fill(
    job(),
    answer({ salary: "$120,000 USD per year", location: "US only" }),
  );

  it("puts back what the model filled in when the page is read again", () => {
    const again = job({ capturedAt: "2026-11-29T12:00:00.000Z" });
    expect(keepFilled(again, stored)).toEqual({
      ...again,
      salary: stored.salary,
      locations: ["US"],
      acceptsLatam: false,
      fromAi: ["salary", "locations"],
    });
  });

  it("prefers what the page now says", () => {
    const again = job({ salary });
    const kept = keepFilled(again, stored);
    expect(kept.salary).toEqual(salary);
    expect(kept.fromAi).toEqual(["locations"]);
  });

  it("remembers that the model was asked and found nothing", () => {
    expect(keepFilled(job(), { ...job(), fromAi: [] }).fromAi).toEqual([]);
  });

  it("leaves a post alone when nothing was filled in before", () => {
    expect(keepFilled(job(), undefined)).toEqual(job());
    expect(keepFilled(job(), job())).toEqual(job());
  });

  it("leaves a post alone when it carries its own answer", () => {
    const fresh = fill(job(), answer({ remote: "Hybrid" }));
    expect(keepFilled(fresh, stored)).toEqual(fresh);
  });
});

describe("AiAnswerSchema", () => {
  it("accepts an answer with nulls, and refuses one with a field missing", () => {
    expect(AiAnswerSchema.safeParse(answer()).success).toBe(true);
    expect(AiAnswerSchema.safeParse({ salary: "x" }).success).toBe(false);
    expect(
      AiAnswerSchema.safeParse({ ...answer(), salary: 120000 }).success,
    ).toBe(false);
  });
});
