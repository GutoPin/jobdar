import { describe, expect, expectTypeOf, it } from "vitest";
import type { z } from "zod";
import { extractJob } from "../../src/extract";
import type { StoreRequest } from "../../src/lib/messages";
import type { JobPost, Profile } from "../../src/lib/model";
import {
  JobPostSchema,
  ProfileSchema,
  StoreRequestSchema,
} from "../../src/lib/schema";

const job = extractJob(
  "Acme | Engineer | REMOTE (LATAM) | $120k–$150k | VISA\n\nTypeScript and Go.",
  {
    url: "https://news.ycombinator.com/item?id=1",
    source: "hackernews",
    company: "Acme",
    title: "Engineer",
    capturedAt: "2026-11-28T12:00:00.000Z",
  },
);

describe("JobPostSchema", () => {
  it("has exactly the shape of the JobPost type", () => {
    expectTypeOf<z.infer<typeof JobPostSchema>>().toEqualTypeOf<JobPost>();
  });

  it("accepts what the extractor produces, unchanged", () => {
    expect(JobPostSchema.parse(job)).toEqual(job);
  });

  it("accepts a post with nothing but the required fields", () => {
    const bare = extractJob("Acme is hiring.", {
      url: "https://example.com/jobs/1",
      source: "generic",
      capturedAt: "2026-11-28T12:00:00.000Z",
    });
    expect(JobPostSchema.parse(bare)).toEqual(bare);
  });

  it("rejects a link that is not http or https", () => {
    for (const url of [
      "javascript:alert(1)",
      "data:text/html,x",
      "not a url",
    ]) {
      expect(JobPostSchema.safeParse({ ...job, url }).success, url).toBe(false);
    }
  });

  it("rejects a field of the wrong type", () => {
    expect(JobPostSchema.safeParse({ ...job, stack: "Go" }).success).toBe(
      false,
    );
    expect(JobPostSchema.safeParse({ ...job, remote: "maybe" }).success).toBe(
      false,
    );
    expect(JobPostSchema.safeParse(null).success).toBe(false);
  });

  it("drops fields it does not know", () => {
    expect(JobPostSchema.parse({ ...job, extra: "x" })).toEqual(job);
  });
});

describe("StoreRequestSchema", () => {
  it("has exactly the shape of the StoreRequest type", () => {
    expectTypeOf<
      z.infer<typeof StoreRequestSchema>
    >().toEqualTypeOf<StoreRequest>();
  });

  it("accepts the requests the background answers", () => {
    expect(
      StoreRequestSchema.safeParse({ type: "jobdar/profile" }).success,
    ).toBe(true);
    expect(
      StoreRequestSchema.safeParse({ type: "jobdar/save", job }).success,
    ).toBe(true);
    expect(
      StoreRequestSchema.safeParse({ type: "jobdar/saved", ids: ["a"] })
        .success,
    ).toBe(true);
  });

  it("rejects anything else", () => {
    for (const message of [
      { type: "jobdar/selected" },
      { type: "jobdar/save" },
      { type: "jobdar/save", job: { ...job, url: "javascript:alert(1)" } },
      { type: "jobdar/saved", ids: "a" },
      "jobdar/save",
      undefined,
    ]) {
      expect(StoreRequestSchema.safeParse(message).success).toBe(false);
    }
  });
});

describe("ProfileSchema", () => {
  const profile = {
    stack: ["TypeScript"],
    minSalary: {
      min: 60000,
      currency: "USD",
      period: "year",
      raw: "60000 USD",
    },
    country: "Argentina",
    timezone: "America/Lima",
    remoteOnly: true,
  };

  it("has exactly the shape of the Profile type", () => {
    expectTypeOf<z.infer<typeof ProfileSchema>>().toEqualTypeOf<Profile>();
  });

  it("accepts a profile with and without a minimum salary", () => {
    expect(ProfileSchema.parse(profile)).toEqual(profile);
    const { minSalary: _, ...without } = profile;
    expect(ProfileSchema.parse(without)).toEqual(without);
  });

  it("rejects a profile with no country, and a salary that is not an amount", () => {
    expect(ProfileSchema.safeParse({ ...profile, country: "" }).success).toBe(
      false,
    );
    expect(
      ProfileSchema.safeParse({
        ...profile,
        minSalary: { ...profile.minSalary, min: Number.NaN },
      }).success,
    ).toBe(false);
  });
});
