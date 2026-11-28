import { describe, expect, it } from "vitest";
import { extractVisa } from "../../src/extract/visa";

describe("extractVisa", () => {
  it("finds an offer of sponsorship", () => {
    expect(extractVisa("Acme | SF (Onsite) | Visa sponsorship | apply")).toBe(
      true,
    );
    expect(extractVisa("Acme | Berlin | ONSITE | VISA + relocation")).toBe(
      true,
    );
    expect(extractVisa("Acme | Hybrid | Visa + €10k Signing Bonus")).toBe(true);
    expect(extractVisa("Acme | Zurich | VISA possible")).toBe(true);
    expect(extractVisa("We sponsor H-1B visas for the right person.")).toBe(
      true,
    );
    expect(extractVisa("We will sponsor your work visa.")).toBe(true);
    expect(extractVisa("Ofrecemos patrocinio de visa.")).toBe(true);
  });

  it("finds a refusal of sponsorship", () => {
    expect(extractVisa("Acme | Remote (US) | No visa sponsorship")).toBe(false);
    expect(extractVisa("Tokyo, Japan (no visa support)")).toBe(false);
    expect(extractVisa("US work authorization required, no sponsorship")).toBe(
      false,
    );
    expect(extractVisa("We are unable to sponsor visas at this time.")).toBe(
      false,
    );
    expect(extractVisa("We cannot sponsor work visas.")).toBe(false);
    expect(extractVisa("We do not offer visa sponsorship.")).toBe(false);
    expect(
      extractVisa("Must be authorized to work in the US without sponsorship."),
    ).toBe(false);
    expect(extractVisa("Visa sponsorship is not available.")).toBe(false);
  });

  it("returns undefined when the post does not mention it", () => {
    expect(extractVisa("Acme | Remote | Full-time")).toBeUndefined();
  });

  it("does not take the card company for a visa", () => {
    expect(
      extractVisa("You have worked on payments at Visa or Mastercard."),
    ).toBeUndefined();
  });
});
