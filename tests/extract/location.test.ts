import { describe, expect, it } from "vitest";
import { extractLocation } from "../../src/extract/location";

type Latam = boolean | "unknown";

describe("extractLocation: who can apply", () => {
  const cases: [text: string, locations: string[], acceptsLatam: Latam][] = [
    ["Acme | Engineer | Remote, US only | $180k", ["US"], false],
    ["Acme | Engineer | Remote (Americas)", ["Americas"], true],
    [
      "Acme | Engineer | Remote - AMERICAS ONLY | Full-time",
      ["Americas"],
      true,
    ],
    ["Acme | Engineer | REMOTE (LATAM)", ["LATAM"], true],
    ["Acme | REMOTE (multiple countries) | Full time", [], "unknown"],
    [
      "Acme | North America, South America, Europe REMOTE | apply",
      ["North America", "South America", "Europe"],
      true,
    ],
    [
      "Acme | Remote (North America & Europe)",
      ["North America", "Europe"],
      false,
    ],
    ["Acme | REMOTE (worldwide, any timezone)", ["Worldwide"], true],
    ["Acme | REMOTE (Canada) | Part-time", ["Canada"], false],
    ["Acme | AI Engineer | REMOTE (EEA) | Full-time", ["EEA"], false],
    ["Acme | Remote (LATAM and EU) | Full Time", ["LATAM", "EU"], true],
    [
      "Acme | PM | REMOTE (US/Canada/Brazil/Poland/UK/India) Full-time",
      ["US", "Canada", "Brazil", "Poland", "UK", "India"],
      true,
    ],
    [
      "Acme | Chicago IL or Remote (US, Brazil or EU)",
      ["US", "Brazil", "EU"],
      true,
    ],
    ["Acme | Engineers | REMOTE(US) | Full Time", ["US"], false],
    [
      "Acme | NYC or REMOTE (US, Europe, South America) | Full-Time",
      ["US", "Europe", "South America"],
      true,
    ],
    ["Acme | Consulting | Fully Remote (US-only)", ["US"], false],
    [
      "Acme | Remote | EMEA, North America | Hiring",
      ["EMEA", "North America"],
      false,
    ],
    [
      "Acme | Switzerland, EU (Remote) | Full-time",
      ["Switzerland", "EU"],
      false,
    ],
    [
      "Acme | New York / London (REMOTE US/Europe considered)",
      ["US", "Europe"],
      false,
    ],
    ["Acme | REMOTE, ALMOST ANYWHERE | New grads", ["Worldwide"], true],
    [
      "Acme | Lead | Remote (US/Canada only) | Full-time",
      ["US", "Canada"],
      false,
    ],
    [
      "Acme | Engineers | 100% Remote (Global) | Full-Time",
      ["Worldwide"],
      true,
    ],
    ["Acme | Founding AE | US Remote | Full-time", ["US"], false],
    [
      "Acme | Security | REMOTE(World) / Brno, Czech Republic",
      ["Worldwide"],
      true,
    ],
    ["Acme | Staff Engineer | REMOTE (US or Canada)", ["US", "Canada"], false],
    ["Acme | Remote (anywhere in the US) | Full-time", ["US"], false],
    ["Acme | Remote (North America)", ["North America"], "unknown"],
  ];

  it.each(cases)("%s", (text, locations, acceptsLatam) => {
    const found = extractLocation(text);
    expect(found.locations).toEqual(locations);
    expect(found.acceptsLatam).toBe(acceptsLatam);
  });

  it("does not read an office next to a remote option as a limit", () => {
    expect(
      extractLocation("Acme | Athens, Greece / REMOTE | Full-time"),
    ).toEqual({
      locations: [],
      acceptsLatam: "unknown",
    });
    expect(extractLocation("Acme | Denver, US | Remote | $130,000")).toEqual({
      locations: [],
      acceptsLatam: "unknown",
    });
  });

  it("follows a list of places past the first few words", () => {
    expect(
      extractLocation(
        "Acme is hiring for remote positions across Pakistan, India and Philippines.",
      ).locations,
    ).toEqual(["Pakistan", "India", "Philippines"]);
  });

  it("does not rule Latin America out when the list is left open", () => {
    expect(
      extractLocation(
        "Acme | Remote or onsite (US + many countries) | Full-time",
      ),
    ).toEqual({ locations: ["US"], acceptsLatam: "unknown" });
  });

  it("reads a country joined to a time zone as a schedule, not a limit", () => {
    expect(
      extractLocation(
        "Acme | Berlin (or remote) | Full-time\n\nSupport Engineer (REMOTE - US/EST hours)",
      ),
    ).toEqual({ locations: [], timezone: "US/EST", acceptsLatam: "unknown" });
  });

  it("does not read the word us as the country", () => {
    expect(extractLocation("Acme | Remote (join us)").locations).toEqual([]);
  });

  it("uses the country of the office for onsite and hybrid roles", () => {
    expect(
      extractLocation(
        "Acme | Developer | Hybrid (Belgium, 3 days/week)",
        "hybrid",
      ),
    ).toEqual({ locations: ["Belgium"], acceptsLatam: false });
    expect(
      extractLocation("Acme | Engineers | ONSITE (NYC,US)", "onsite"),
    ).toEqual({
      locations: ["US"],
      acceptsLatam: false,
    });
    expect(
      extractLocation(
        "Acme | ML Engineer | Geneva, Switzerland | HYBRID",
        "hybrid",
      ),
    ).toEqual({ locations: ["Switzerland"], acceptsLatam: false });
    expect(
      extractLocation("Acme | On-site in Stockholm, Sweden", "onsite"),
    ).toEqual({
      locations: ["Sweden"],
      acceptsLatam: false,
    });
  });

  it("finds limits stated in the body", () => {
    expect(
      extractLocation(
        "Acme | iOS Engineer | Contract\n\nWe are only hiring applicants in the US, Canada, and Japan at the moment.",
      ).locations,
    ).toEqual(["US", "Canada", "Japan"]);
    expect(
      extractLocation("Software Engineer - US Work Authorization Required")
        .locations,
    ).toEqual(["US"]);
    expect(
      extractLocation("Acme | Security Engineer | U.S. Citizens").locations,
    ).toEqual(["US"]);
    expect(
      extractLocation(
        "Acme | Engineer\n\nYou must be authorized to work in the UK.",
      ).locations,
    ).toEqual(["UK"]);
    expect(
      extractLocation(
        "Acme | Engineer | Remote\n\nCandidates must be based in the United States.",
      ).locations,
    ).toEqual(["US"]);
    expect(
      extractLocation(
        "Acme | Engineer\n\nEngineering is fully remote across Europe.",
      ).locations,
    ).toEqual(["Europe"]);
    expect(
      extractLocation("Acme | Engineer\n\nRemote globally, flexible hours.")
        .locations,
    ).toEqual(["Worldwide"]);
  });

  it("does not take the company's home or its customers for a limit", () => {
    const text =
      "Acme | Engineer | Remote | Full-time\n\nWe are a small UK-based company serving customers in the US and larger enterprises in LATAM.";
    expect(extractLocation(text)).toEqual({
      locations: [],
      acceptsLatam: "unknown",
    });
  });

  it("lets the header decide when it names a place, whatever the body adds", () => {
    // a job board's own location field against the company's standard text
    expect(
      extractLocation(
        "Acme | Engineer | Remote, Canada\n\nAbout us\nRemote-Global\nWe hire in many places.",
      ),
    ).toEqual({ locations: ["Canada"], acceptsLatam: false });
    expect(
      extractLocation(
        "Acme | Engineer | Remote, United Kingdom\n\nThe salary range below is for residents of the United States only.",
      ),
    ).toEqual({ locations: ["UK"], acceptsLatam: false });
  });

  it("still reads the body when the header names no place", () => {
    expect(
      extractLocation(
        "Acme | Engineer | Remote\n\nThis role is open to candidates based in the US and Europe.",
      ).locations,
    ).toEqual(["US", "Europe"]);
  });

  it("does not take a job title for a place", () => {
    expect(
      extractLocation(
        "Acme | Global Demo Engineer | San Francisco, California | Onsite",
      ),
    ).toEqual({ locations: ["US"], acceptsLatam: false });
  });
});

describe("extractLocation: time zone", () => {
  const cases: [
    text: string,
    timezone: string | undefined,
    locations: string[],
  ][] = [
    ["Remote, must overlap with EST ±3h", "EST ±3h", []],
    ["Acme | REMOTE (anywhere, EST hours) | $23-34/hr", "EST", ["Worldwide"]],
    [
      "Acme | Remote (US/EU timezones preferred) | Full-time",
      "US/EU timezones",
      [],
    ],
    ["Acme | PM | REMOTE (US Timezones) | Full-time", "US Timezones", []],
    ["Acme | Remote (EU time zone) + Quarterly Meet-ups", "EU time zone", []],
    ["Acme | Berlin, Germany | REMOTE (CET) | Full-time", "CET", []],
    [
      "Acme | REMOTE (US/Canada, Pacific Time hours) | Full-time",
      "Pacific Time",
      ["US", "Canada"],
    ],
    ["Acme | REMOTE (PT to ET overlap preferred) | $130K", "PT to ET", []],
    [
      "Acme | Remote (U.S. Eastern/Central Time) | Security",
      "U.S. Eastern/Central Time",
      [],
    ],
    [
      "Acme | REMOTE (all remote) | Hiring GMT-8 to GMT+2",
      "GMT-8 to GMT+2",
      [],
    ],
    ["Location: Bangalore, India (IST / UTC+5:30)", "UTC+5:30", []],
    [
      "Acme | REMOTE (Worldwide, Berlin timezone overlap preferred)",
      "Berlin timezone",
      ["Worldwide"],
    ],
    ["Acme | REMOTE (worldwide, any timezone)", undefined, ["Worldwide"]],
    ["Acme | Remote | Full-time", undefined, []],
    ["Acme | Remote | Middle Eastern timezones", undefined, []],
  ];

  it.each(cases)("%s", (text, timezone, locations) => {
    const found = extractLocation(text);
    expect(found.timezone).toBe(timezone);
    expect(found.locations).toEqual(locations);
  });
});

describe("extractLocation: cities and states", () => {
  const cases: [text: string, locations: string[], acceptsLatam: Latam][] = [
    // an office: the city says which country it is in
    ["Acme | Engineer | ONSITE | San Francisco", ["US"], false],
    ["Acme | Engineer | Jersey City, NJ | ONSITE", ["US"], false],
    ["Acme | Engineer | Boise, Idaho | HYBRID", ["US"], false],
    ["Acme | Engineer | Toronto, CA | Hybrid", ["Canada"], false],
    ["Acme | Engineer | Bangalore, IN | Onsite", ["India"], false],
    ["Acme | Engineer | ONSITE | Bogotá", ["Colombia"], true],
    ["Acme | Engineer | Mexico City | Hybrid", ["Mexico"], true],
    ["Acme | Engineer | New Mexico | Onsite", ["US"], false],
    [
      "Acme | Engineer | ONSITE (Canada or Buffalo, NY)",
      ["Canada", "US"],
      false,
    ],
    // a remote role: the city may only be where the company is
    ["Acme | Engineer | New York / Toronto | Remote", [], "unknown"],
    ["Acme | Engineer | Berlin, Germany | REMOTE", [], "unknown"],
    ["Acme | Engineer | Remote or San Francisco", [], "unknown"],
    ["Acme | NYC or REMOTE (US, Europe)", ["US", "Europe"], false],
    ["Acme | Berlin | REMOTE (Worldwide)", ["Worldwide"], true],
    // a limit in the text beats the city in the header
    ["Acme | Engineer | Lima, Perú | Onsite", ["Peru"], true],
    ["Acme | NYC | Remote\nYou must be based in Canada.", ["Canada"], false],
    ["Acme | Remote\nCandidates must reside in Texas.", ["US"], false],
    // not a place here
    ["Boston Scientific | Engineer | Berlin | ONSITE", ["Germany"], false],
    ["Acme | Remote\nOur founders met in Paris.", [], "unknown"],
    ["Acme | Elixir, Phoenix | Remote", [], "unknown"],
    ["Acme | Engineer, OR Designer | Remote", [], "unknown"],
  ];

  it.each(cases)("%s", (text, locations, acceptsLatam) => {
    const found = extractLocation(text);
    expect(found.locations).toEqual(locations);
    expect(found.acceptsLatam).toBe(acceptsLatam);
  });
});
