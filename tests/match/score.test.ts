import { describe, expect, it } from "vitest";
import { extractJob } from "../../src/extract";
import { extractLocation } from "../../src/extract/location";
import type { JobPost, Profile } from "../../src/lib/model";
import {
  CAP,
  COUNTRIES,
  REGIONS,
  scoreJob,
  WEIGHTS,
} from "../../src/match/score";

const texts = import.meta.glob<string>("../fixtures/posts/*.txt", {
  query: "?raw",
  import: "default",
  eager: true,
});

/** Someone in Argentina who wants remote work only and at least 60k USD a year. */
const me: Profile = {
  stack: ["TypeScript", "React", "Node.js", "PostgreSQL", "Python", "AWS"],
  minSalary: { min: 60000, currency: "USD", period: "year", raw: "60000 USD" },
  country: "Argentina",
  timezone: "America/Argentina/Buenos_Aires",
  remoteOnly: true,
};

/** A post that fits `me` on every count, to change one thing at a time. */
const fits: JobPost = {
  id: "1",
  url: "https://example.com/1",
  source: "test",
  stack: ["TypeScript", "React"],
  salary: { min: 70000, max: 90000, currency: "USD", period: "year", raw: "" },
  remote: "remote",
  locations: ["LATAM"],
  acceptsLatam: true,
  capturedAt: "2026-11-28T12:00:00.000Z",
};
const post = (changes: Partial<JobPost>): JobPost => ({ ...fits, ...changes });
const score = (changes: Partial<JobPost>, profile = me) =>
  scoreJob(post(changes), profile).score;

describe("scoreJob", () => {
  it("has weights that add up to 100, and the time zone on top", () => {
    expect(WEIGHTS).toEqual({
      stack: 40,
      location: 25,
      remote: 20,
      salary: 15,
      timezone: 10,
    });
  });

  it("gives 100 to a post that fits on every count, with a reason for each", () => {
    expect(scoreJob(fits, me)).toEqual({
      score: 100,
      reasons: [
        { about: "stack", matched: 2, of: 2 },
        { about: "remote", fit: "yes", remote: "remote" },
        { about: "location", fit: "yes", latam: false },
        { about: "salary", fit: "yes", stated: true },
      ],
    });
  });

  it("counts the share of the post's technologies that are in the profile", () => {
    // 1 of 4: 40 × 0.25 = 10 of the 40 points for stack
    expect(score({ stack: ["TypeScript", "Go", "Rust", "Kafka"] })).toBe(70);
    expect(score({ stack: ["Go", "Rust"] })).toBe(60);
    expect(
      scoreJob(post({ stack: ["TypeScript", "Go", "Rust", "Kafka"] }), me)
        .reasons[0],
    ).toEqual({ about: "stack", matched: 1, of: 4 });
  });

  it("gives half the points for what the post does not say", () => {
    expect(score({ stack: [] })).toBe(80);
    expect(score({ remote: "unknown" })).toBe(90);
    expect(score({ locations: [], acceptsLatam: "unknown" })).toBe(88); // 87.5
    expect(score({ salary: undefined })).toBe(93); // 92.5
    // a post that says nothing at all is a coin toss
    expect(
      score({
        stack: [],
        remote: "unknown",
        locations: [],
        acceptsLatam: "unknown",
        salary: undefined,
      }),
    ).toBe(50);
  });

  it(`caps at ${CAP} a post that does not hire where the candidate lives`, () => {
    expect(score({ locations: ["US"], acceptsLatam: false })).toBe(CAP);
    expect(
      scoreJob(post({ locations: ["US"], acceptsLatam: false }), me).reasons[2],
    ).toEqual({ about: "location", fit: "no", latam: true });
  });

  it("goes by the candidate's country, not by Latin America as a whole", () => {
    const brazilOnly = {
      locations: ["US", "Brazil", "EU"],
      acceptsLatam: true,
    };
    expect(score(brazilOnly)).toBe(CAP);
    expect(scoreJob(post(brazilOnly), me).reasons[2]).toEqual({
      about: "location",
      fit: "no",
      latam: false,
    });
    expect(score(brazilOnly, { ...me, country: "Brazil" })).toBe(100);
    expect(score(brazilOnly, { ...me, country: "Germany" })).toBe(100);
  });

  it("knows which regions a country is in", () => {
    for (const locations of [
      ["Worldwide"],
      ["Argentina"],
      ["LATAM"],
      ["Americas"],
      ["South America"],
    ]) {
      expect(score({ locations })).toBe(100);
    }
    for (const locations of [["North America"], ["EMEA"], ["Canada", "UK"]]) {
      expect(score({ locations, acceptsLatam: false })).toBe(CAP);
    }
    expect(
      score({ locations: ["North America"] }, { ...me, country: "Mexico" }),
    ).toBe(100);
    expect(score({ locations: ["EEA"] }, { ...me, country: "Norway" })).toBe(
      100,
    );
  });

  it("does not rule a post out when its list of places was left open", () => {
    // "US + many other countries": the extractor says unknown, and so do we
    const open = { locations: ["US"], acceptsLatam: "unknown" as const };
    expect(score(open)).toBe(88);
    expect(scoreJob(post(open), me).reasons[2]).toMatchObject({
      fit: "unknown",
    });
  });

  it("caps an office job for someone who wants remote only", () => {
    expect(score({ remote: "onsite" })).toBe(CAP);
    expect(score({ remote: "hybrid" })).toBe(CAP);
    expect(scoreJob(post({ remote: "hybrid" }), me).reasons[1]).toEqual({
      about: "remote",
      fit: "no",
      remote: "hybrid",
    });
  });

  it("leaves the work mode out for someone who did not ask for remote", () => {
    const flexible = { ...me, remoteOnly: false };
    expect(score({ remote: "onsite" }, flexible)).toBe(100);
    expect(
      scoreJob(post({ remote: "onsite" }), flexible).reasons.map(
        (reason) => reason.about,
      ),
    ).toEqual(["stack", "location", "salary"]);
    // and the other weights fill the 100: 1 of 2 in stack is 20 of 80 lost
    expect(score({ stack: ["TypeScript", "Go"] }, flexible)).toBe(75);
  });

  it("compares pay per year: 12 months, 2080 hours", () => {
    const month = (max: number) =>
      score({
        salary: { min: 1000, max, currency: "USD", period: "month", raw: "" },
      });
    expect(month(5000)).toBe(100);
    expect(month(4999)).toBe(85);
    const hour = (max: number) =>
      score({
        salary: { min: 10, max, currency: "USD", period: "hour", raw: "" },
      });
    expect(hour(29)).toBe(100); // 60,320 a year
    expect(hour(28)).toBe(85); // 58,240
  });

  it("goes by the top of a range, and does not guess past an open one", () => {
    const pay = (salary: Partial<JobPost["salary"]>) =>
      scoreJob(
        post({
          salary: { currency: "USD", period: "year", raw: "", ...salary },
        }),
        me,
      ).reasons[3];
    expect(pay({ min: 40000, max: 60000 })).toMatchObject({ fit: "yes" });
    expect(pay({ min: 40000, max: 59000 })).toMatchObject({ fit: "no" });
    expect(pay({ max: 50000 })).toMatchObject({ fit: "no" });
    expect(pay({ min: 65000 })).toMatchObject({ fit: "yes" });
    // "from 50k" may well reach 60k
    expect(pay({ min: 50000 })).toEqual({
      about: "salary",
      fit: "unknown",
      stated: true,
    });
  });

  it("converts currencies, and says nothing when the result is close", () => {
    const pay = (max: number, currency: string) =>
      scoreJob(post({ salary: { max, currency, period: "year", raw: "" } }), me)
        .reasons[3];
    // 1 EUR was 1.0856 USD: 60k USD is 55.3k EUR
    expect(pay(80000, "EUR")).toEqual({
      about: "salary",
      fit: "yes",
      stated: true,
      converted: true,
    });
    expect(pay(40000, "EUR")).toMatchObject({ fit: "no", converted: true });
    // a rate a few months old could turn these around
    expect(pay(58000, "EUR")).toMatchObject({ fit: "unknown" });
    expect(pay(52000, "EUR")).toMatchObject({ fit: "unknown" });
    // no rate for this one
    expect(pay(9e9, "ARS")).toEqual({
      about: "salary",
      fit: "unknown",
      stated: true,
    });
    expect(scoreJob(post({ salary: undefined }), me).reasons[3]).toEqual({
      about: "salary",
      fit: "unknown",
      stated: false,
    });
  });

  it("counts the time zone only when the post names one it can place", () => {
    expect(scoreJob(post({ timezone: "EST" }), me)).toMatchObject({
      score: 100,
      reasons: [{}, {}, {}, {}, { about: "timezone", fit: "yes", hours: 2 }],
    });
    // 100 of 110
    expect(scoreJob(post({ timezone: "PST" }), me)).toMatchObject({
      score: 91,
      reasons: [{}, {}, {}, {}, { about: "timezone", fit: "no", hours: 5 }],
    });
    expect(scoreJob(post({ timezone: "Gotham timezone" }), me)).toEqual(
      scoreJob(fits, me),
    );
  });

  it("leaves out what the profile does not state", () => {
    const { minSalary: _, ...noSalary } = me;
    expect(
      scoreJob(post({ salary: undefined }), noSalary).reasons.map(
        (reason) => reason.about,
      ),
    ).toEqual(["stack", "remote", "location"]);
    expect(scoreJob(post({ salary: undefined }), noSalary).score).toBe(100);
    expect(
      scoreJob(post({ stack: ["Go"] }), { ...me, stack: [] }).reasons.map(
        (reason) => reason.about,
      ),
    ).toEqual(["remote", "location", "salary"]);
  });

  it("is not thrown by the letter case of a hand-edited profile", () => {
    expect(score({}, { ...me, stack: ["typescript", "REACT"] })).toBe(100);
  });
});

describe("scoreJob on real posts", () => {
  // Written by reading each post as `me`, before the function existed.
  // stack 40 · location 25 · remote 20 · salary 15 · time zone 10 if named; unknown = half; ruled out = 20
  const EXPECTED: Record<string, number> = {
    // 1/8 stack (5) + worldwide (25) + remote (20) + 5,000 EUR a month is close to the minimum (7.5)
    "01-devops-worldwide-eur-monthly": 58,
    "02-engineer-canada-usd-hourly": CAP, // Canada only
    "03-product-engineer-europe-funding": CAP, // Europe only
    "04-founding-engineer-onsite-visa": CAP, // onsite
    "05-developer-hybrid-signing-bonus": CAP, // hybrid, Belgium
    "06-fullstack-remote-us-only": CAP, // US only, however good the rest
    "07-ai-engineer-us-brazil-eu-no-visa": CAP, // Brazil is not Argentina
    // 2/12 stack (6.7) + LATAM (25) + remote (20) + no pay stated (7.5)
    "08-devops-latam-and-eu": 59,
    // no stack named (20) + Americas (25) + remote (20) + no pay stated (7.5)
    "09-data-americas-only": 73,
    "10-lead-engineer-onsite-usd-range": CAP, // onsite
    "11-fullstack-onsite-funding-only": CAP, // onsite, US
    // hybrid in Switzerland:
    // 1/7 stack (5.7) + pay in CHF (15)
    "12-ml-engineer-hybrid-chf-monthly": CAP,
    // 4/8 stack (20) + worldwide (25) + remote (20) + pay in EUR (15) + Berlin is 4 h away (10), of 110
    "13-staff-engineer-worldwide-berlin-overlap": 82,
    "14-backend-us-canada-pacific-hours": CAP, // US and Canada only
    // 3/6 stack (20) + worldwide (25) + remote (20) + $34/h is 70k (15) + EST is 2 h away (10), of 110
    "15-product-engineer-anywhere-est-hourly": 82,
  };

  it.each(Object.entries(EXPECTED))("%s scores %i", (file, expected) => {
    const text = texts[`../fixtures/posts/${file}.txt`];
    expect(text).toBeDefined();
    const job = extractJob(text ?? "", {
      url: "https://example.com/1",
      source: "test",
      capturedAt: "2026-11-28T12:00:00.000Z",
    });
    expect(scoreJob(job, me).score).toBe(expected);
  });

  it("covers every fixture", () => {
    expect(Object.keys(EXPECTED)).toHaveLength(Object.keys(texts).length);
  });
});

describe("the table of countries and regions", () => {
  it("only uses names the extractor gives", () => {
    // a misspelt name would never match, and the post would be ruled out
    const names = new Set([...COUNTRIES, ...Object.values(REGIONS).flat()]);
    for (const name of names) {
      expect(
        extractLocation(`Acme | Engineer | Remote (${name})`).locations,
      ).toEqual([name]);
    }
  });

  it("lists the countries in order, for the profile form", () => {
    expect(COUNTRIES).toEqual([...COUNTRIES].sort());
    expect(COUNTRIES).toContain("Argentina");
    expect(COUNTRIES).not.toContain("LATAM");
  });
});
