import { describe, expect, it } from "vitest";
import {
  NO_VIEW,
  shows,
  type ThreadPost,
  type View,
} from "../../src/lib/thread";
import type { Match } from "../../src/match/score";

const match = (
  score: number,
  location: "yes" | "no" | "unknown",
  remote: "yes" | "no" = "yes",
): Match => ({
  score,
  reasons: [
    { about: "remote", fit: remote, remote: "remote" },
    { about: "location", fit: location, latam: false },
  ],
});
const post = (changes: Partial<ThreadPost> = {}): ThreadPost => ({
  text: "Acme | Engineer | React",
  fresh: false,
  dismissed: false,
  ...changes,
});
const seen = (changes: Partial<ThreadPost>, view: Partial<View>, query = "") =>
  shows(post(changes), { ...NO_VIEW, ...view }, query);

describe("shows", () => {
  it("shows everything but the dismissed at first", () => {
    expect(seen({}, {})).toBe(true);
    expect(seen({ dismissed: true }, {})).toBe(false);
    expect(seen({ dismissed: true }, { dismissed: true })).toBe(true);
  });

  it("leaves out what the profile rules out", () => {
    const possible = { show: "possible" } as const;
    expect(seen({ match: match(50, "unknown") }, possible)).toBe(true);
    expect(seen({ match: match(20, "no") }, possible)).toBe(false);
    expect(seen({ match: match(20, "yes", "no") }, possible)).toBe(false);
  });

  it("keeps the posts that say they accept the country", () => {
    const accepts = { show: "accepts" } as const;
    expect(seen({ match: match(50, "yes") }, accepts)).toBe(true);
    expect(seen({ match: match(50, "unknown") }, accepts)).toBe(false);
    expect(seen({ match: match(20, "yes", "no") }, accepts)).toBe(false);
  });

  it("takes a post opened by a visa for possible, not for one that accepts the country", () => {
    const sponsored: Match = {
      score: 60,
      reasons: [
        { about: "location", fit: "unknown", latam: false, visa: true },
      ],
    };
    expect(seen({ match: sponsored }, { show: "possible" })).toBe(true);
    expect(seen({ match: sponsored }, { show: "accepts" })).toBe(false);
  });

  it("keeps the good scores", () => {
    expect(seen({ match: match(70, "yes") }, { show: "good" })).toBe(true);
    expect(seen({ match: match(69, "yes") }, { show: "good" })).toBe(false);
  });

  it("filters nothing by profile when there is none", () => {
    expect(seen({}, { show: "good" })).toBe(true);
  });

  it("keeps the new ones", () => {
    expect(seen({ fresh: true }, { fresh: true })).toBe(true);
    expect(seen({ fresh: false }, { fresh: true })).toBe(false);
  });

  it("searches the text, whatever the case and the accents", () => {
    expect(seen({}, {}, " REACT ")).toBe(true);
    expect(seen({ text: "Diseño" }, {}, "diseno")).toBe(true);
    expect(seen({}, {}, "cobol")).toBe(false);
  });
});
