import { describe, expect, it } from "vitest";
import type { Profile } from "../../src/lib/model";
import { fromForm, toForm } from "../../src/lib/profile";

const profile: Profile = {
  stack: ["TypeScript", "React", "Node.js"],
  minSalary: { min: 4500, currency: "USD", period: "month", raw: "4500 USD" },
  country: "Peru",
  timezone: "America/Lima",
  remoteOnly: true,
};

describe("toForm", () => {
  it("starts empty, with the browser's time zone filled in", () => {
    expect(toForm(undefined, "America/Bogota")).toEqual({
      stack: "",
      country: "",
      timezone: "America/Bogota",
      remoteOnly: false,
      relocate: false,
      amount: "",
      currency: "USD",
      period: "year",
    });
  });

  it("shows a saved profile, keeping its own time zone", () => {
    expect(toForm(profile, "Europe/Madrid")).toEqual({
      stack: "TypeScript, React, Node.js",
      country: "Peru",
      timezone: "America/Lima",
      remoteOnly: true,
      relocate: false,
      amount: "4500",
      currency: "USD",
      period: "month",
    });
  });
});

describe("fromForm", () => {
  it("gives back the profile it was shown", () => {
    expect(fromForm(toForm(profile, "x"))).toEqual({ profile, unknown: [] });
  });

  it("keeps the wish to move for a visa, and leaves it out when there is none", () => {
    const mover = { ...profile, relocate: true };
    expect(toForm(mover, "x").relocate).toBe(true);
    expect(fromForm(toForm(mover, "x")).profile).toEqual(mover);
    expect("relocate" in fromForm(toForm(profile, "x")).profile).toBe(false);
  });

  it("reads technologies however they are typed, and says which it does not know", () => {
    const { profile: read, unknown } = fromForm({
      ...toForm(profile, "x"),
      stack: "ts, reactjs,postgres\n k8s, Cobol 85 , ,",
    });
    expect(read.stack).toEqual([
      "TypeScript",
      "React",
      "PostgreSQL",
      "Kubernetes",
    ]);
    expect(unknown).toEqual(["Cobol 85"]);
  });

  it("does not mind the letter case: in this field every word is a technology", () => {
    expect(
      fromForm({ ...toForm(profile, "x"), stack: "go, GO, r, js, aws" }).profile
        .stack,
    ).toEqual(["Go", "R", "JavaScript", "AWS"]);
  });

  it("names a technology once", () => {
    expect(
      fromForm({ ...toForm(profile, "x"), stack: "TS, typescript, React" })
        .profile.stack,
    ).toEqual(["TypeScript", "React"]);
  });

  it("leaves the minimum salary out when no amount is given", () => {
    for (const amount of ["", "  ", "0", "abc", "-5"]) {
      expect(
        fromForm({ ...toForm(profile, "x"), amount }).profile,
      ).not.toHaveProperty("minSalary");
    }
  });

  it("trims what was typed around the time zone", () => {
    expect(
      fromForm({ ...toForm(profile, "x"), timezone: " America/Lima " }).profile
        .timezone,
    ).toBe("America/Lima");
  });
});
