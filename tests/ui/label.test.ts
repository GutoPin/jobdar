import { describe, expect, it } from "vitest";
import type { JobPost } from "../../src/lib/model";
import { t } from "../../src/lib/strings";
import type { Match } from "../../src/match/score";
import { detailRows, labelParts, matchParts } from "../../src/ui/label";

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
    expect(parts.where).toBe("Solo EE. UU., Canadá");
    expect(parts.whereTone).toBe("closed");
  });

  it("marks a role that Latin America can apply to", () => {
    const parts = labelParts(
      job({ remote: "remote", locations: ["LATAM", "EU"], acceptsLatam: true }),
    );
    expect(parts.where).toBe("LATAM, UE");
    expect(parts.whereTone).toBe("open");
  });

  it("names the office of an on-site role as it is", () => {
    const parts = labelParts(
      job({ remote: "onsite", locations: ["Germany"], acceptsLatam: false }),
    );
    expect(parts.mode).toBe(t.remote.onsite);
    expect(parts.where).toBe("Alemania");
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
      ai: { mode: false, where: false, salary: false },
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
    expect(parts.where).toBe("Todo el mundo");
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

describe("what the AI filled in", () => {
  const filled = job({
    remote: "remote",
    locations: ["US"],
    acceptsLatam: false,
    timezone: "EST",
    salary: { min: 1, currency: "USD", period: "year", raw: "$120k" },
    fromAi: ["salary", "locations"],
  });

  it("is marked on the label, part by part", () => {
    expect(labelParts(filled).ai).toEqual({
      mode: false,
      where: true,
      salary: true,
    });
    expect(labelParts(job({ remote: "remote" })).ai).toEqual({
      mode: false,
      where: false,
      salary: false,
    });
  });

  it("is marked in the detail, row by row", () => {
    const rows = new Map(detailRows(filled));
    expect(rows.get(t.fields.salary)).toBe(`$120k (USD, al año) ${t.ai.tag}`);
    expect(rows.get(t.fields.locations)).toBe(`EE. UU. ${t.ai.tag}`);
    expect(rows.get(t.fields.timezone)).toBe(`EST ${t.ai.tag}`);
    expect(rows.get(t.fields.acceptsLatam)).toBe(`${t.no} ${t.ai.tag}`);
    expect(rows.get(t.fields.remote)).toBe(t.remote.remote);
  });

  it("does not mark a row that has nothing in it", () => {
    const rows = new Map(
      detailRows(job({ locations: ["US"], fromAi: ["locations"] })),
    );
    expect(rows.get(t.fields.timezone)).toBe(t.notStated);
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
      [t.fields.locations]: "EE. UU.",
      [t.fields.timezone]: "EST",
      [t.fields.acceptsLatam]: t.no,
      [t.fields.salary]: `$55 - $75/hr (USD, ${t.period.hour})`,
      [t.fields.visa]: t.yes,
      [t.fields.stack]: "Go, Rust",
    });
  });
});

describe("matchParts", () => {
  const match = (over: Partial<Match> = {}): Match => ({
    score: 80,
    reasons: [],
    ...over,
  });
  const words = (reasons: Match["reasons"]) =>
    matchParts(match({ reasons }), "Argentina").reasons;

  it("marks a good score and a ruled-out one, and leaves the middle plain", () => {
    expect(matchParts(match({ score: 70 }), "Peru").tone).toBe("open");
    expect(matchParts(match({ score: 69 }), "Peru").tone).toBeUndefined();
    expect(matchParts(match({ score: 21 }), "Peru").tone).toBeUndefined();
    expect(matchParts(match({ score: 20 }), "Peru").tone).toBe("closed");
  });

  it("says how much of the post's stack is in the profile", () => {
    expect(words([{ about: "stack", matched: 4, of: 6 }])).toEqual([
      { text: "4/6 de tu stack", tone: "open", hint: t.reason.stackHint(4, 6) },
    ]);
    expect(words([{ about: "stack", matched: 1, of: 6 }])[0]?.tone).toBe(
      undefined,
    );
    expect(words([{ about: "stack", matched: 0, of: 6 }])[0]?.tone).toBe(
      "closed",
    );
    expect(words([{ about: "stack", matched: 0, of: 0 }])).toEqual([
      { text: t.reason.noStack },
    ]);
  });

  it("names the work mode", () => {
    expect(
      words([
        { about: "remote", fit: "yes", remote: "remote" },
        { about: "remote", fit: "no", remote: "hybrid" },
        { about: "remote", fit: "no", remote: "onsite" },
        { about: "remote", fit: "unknown", remote: "unknown" },
      ]),
    ).toEqual([
      { text: "remoto", tone: "open" },
      { text: "híbrido", tone: "closed" },
      { text: "presencial", tone: "closed" },
      { text: t.reason.remote.unknown },
    ]);
  });

  it("says whether the post hires where the candidate lives", () => {
    expect(
      words([
        { about: "location", fit: "yes", latam: false },
        { about: "location", fit: "no", latam: true },
        { about: "location", fit: "no", latam: false },
        { about: "location", fit: "unknown", latam: false },
      ]),
    ).toEqual([
      { text: "acepta Argentina", tone: "open" },
      { text: "no acepta LATAM", tone: "closed" },
      { text: "no acepta Argentina", tone: "closed" },
      { text: t.reason.noPlace },
    ]);
  });

  it("says how the pay compares, or why it cannot tell", () => {
    expect(
      words([
        { about: "salary", fit: "yes", stated: true },
        { about: "salary", fit: "no", stated: true },
        { about: "salary", fit: "unknown", stated: true },
        { about: "salary", fit: "unknown", stated: false },
        { about: "salary", fit: "yes", stated: true, converted: true },
        { about: "salary", fit: "unknown", stated: true, converted: true },
      ]),
    ).toEqual([
      { text: t.reason.pays, tone: "open" },
      { text: t.reason.paysLess, tone: "closed" },
      { text: t.reason.otherSalary },
      { text: t.reason.noSalary },
      { text: t.reason.pays, tone: "open", hint: t.reason.convertedHint },
      { text: "paga cerca de tu mínimo", hint: t.reason.convertedHint },
    ]);
  });

  it("says how far the post's time zone is", () => {
    expect(
      words([
        { about: "timezone", fit: "yes", hours: 0 },
        { about: "timezone", fit: "yes", hours: 2 },
        { about: "timezone", fit: "no", hours: 10.5 },
      ]),
    ).toEqual([
      { text: "tu zona horaria", tone: "open" },
      { text: "a 2 h de tu zona", tone: "open" },
      { text: "a 10,5 h de tu zona", tone: "closed" },
    ]);
  });
});

describe("detailRows with a profile", () => {
  it("starts with the score and its reasons", () => {
    const parts = matchParts(
      {
        score: 20,
        reasons: [
          { about: "stack", matched: 2, of: 3 },
          { about: "location", fit: "no", latam: true },
        ],
      },
      "Argentina",
    );
    expect(detailRows(job(), parts)[0]).toEqual([
      t.score,
      "20 de 100 · 2/3 de tu stack · no acepta LATAM",
    ]);
    expect(detailRows(job(), parts)).toHaveLength(detailRows(job()).length + 1);
  });
});

describe("place names", () => {
  it("are shown in Spanish, in the reasons too", () => {
    const reasons: Match["reasons"] = [
      { about: "location", fit: "yes", latam: false },
    ];
    expect(matchParts({ score: 80, reasons }, "Peru").reasons[0]?.text).toBe(
      "acepta Perú",
    );
    const rows = detailRows(job({ locations: ["Brazil", "Worldwide"] }));
    expect(rows).toContainEqual(["Ubicación", "Brasil, Todo el mundo"]);
  });
});
