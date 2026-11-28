import { describe, expect, it } from "vitest";
import { extractRemote } from "../../src/extract/remote";

describe("extractRemote", () => {
  it("recognises remote roles", () => {
    expect(extractRemote("Acme | Engineer | REMOTE | Full-time")).toBe(
      "remote",
    );
    expect(extractRemote("Acme | Remote (US) | Full-time")).toBe("remote");
    expect(extractRemote("Acme | Fully remote")).toBe("remote");
    expect(extractRemote("Acme | 100% Remote (Global)")).toBe("remote");
    expect(extractRemote("Acme | work from anywhere")).toBe("remote");
    expect(extractRemote("Acme | Desarrollador | Remoto")).toBe("remote");
    expect(extractRemote("Support roles, working remotely in the US")).toBe(
      "remote",
    );
  });

  it("recognises onsite roles", () => {
    expect(extractRemote("Acme | Engineer | ONSITE | Berlin")).toBe("onsite");
    expect(extractRemote("Acme | On-site in Stockholm")).toBe("onsite");
    expect(extractRemote("Acme | Atlanta, GA (In Person)")).toBe("onsite");
    expect(extractRemote("Acme | SF Bay | On site (office!)")).toBe("onsite");
    expect(extractRemote("Acme | NYC | In Office")).toBe("onsite");
    expect(extractRemote("Acme | Lima | Presencial")).toBe("onsite");
  });

  it("recognises hybrid roles", () => {
    expect(extractRemote("Acme | Hybrid (Belgium, 3 days/week)")).toBe(
      "hybrid",
    );
    expect(extractRemote("Acme | HYBRID, 2+ days in office")).toBe("hybrid");
    expect(extractRemote("Acme | NYC | 3 days in the office")).toBe("hybrid");
    expect(extractRemote("Acme | Madrid | Híbrido")).toBe("hybrid");
  });

  it("reads an office schedule of some days a week as hybrid", () => {
    expect(extractRemote("Acme | LA | On-site 2-3x per week")).toBe("hybrid");
    expect(
      extractRemote("Acme | London | ONSITE (hybrid, 3 days/week in office)"),
    ).toBe("hybrid");
    expect(extractRemote("Acme | SF | ONSITE (5 days/week)")).toBe("onsite");
  });

  it("reads onsite with part of the week remote as hybrid", () => {
    expect(extractRemote("Acme | Cologne | ONSITE (part remote)")).toBe(
      "hybrid",
    );
    expect(extractRemote("Acme | London | ONSITE+PART REMOTE")).toBe("hybrid");
  });

  it("says remote when remote is one of the options", () => {
    expect(extractRemote("Acme | REMOTE or HYBRID")).toBe("remote");
    expect(extractRemote("Acme | Remote or NYC Hybrid")).toBe("remote");
    expect(extractRemote("Acme | REMOTE (US) or ONSITE in Reno, NV")).toBe(
      "remote",
    );
    expect(extractRemote("Acme | Detroit preferred; remote considered")).toBe(
      "remote",
    );
  });

  it("does not take a refusal of remote work as remote", () => {
    expect(extractRemote("Acme | Berlin | No remote")).toBe("onsite");
    expect(extractRemote("Acme | Berlin | This is not a remote position")).toBe(
      "onsite",
    );
    expect(extractRemote("Acme | Tokyo | remote work is not possible")).toBe(
      "onsite",
    );
  });

  it("returns unknown when the post does not say", () => {
    expect(extractRemote("Acme | Senior Engineer | Full-time")).toBe("unknown");
  });

  it("trusts the first line over the rest of the post", () => {
    expect(
      extractRemote(
        "Acme | Engineer | ONSITE | Lisbon\n\nYou will work with our remote team in Asia.",
      ),
    ).toBe("onsite");
  });

  it("falls back to the body when the first line says nothing", () => {
    expect(
      extractRemote("Acme is hiring engineers\n\nThis role is fully remote."),
    ).toBe("remote");
    expect(
      extractRemote(
        "Acme is hiring\n\nWe work from our office in Austin, on-site.",
      ),
    ).toBe("onsite");
  });

  it("does not confuse remote-something technology with remote work", () => {
    expect(
      extractRemote("Acme is hiring\n\nWe build remote sensing satellites."),
    ).toBe("unknown");
  });
});
