import type { JobPost, Profile, Remote, Salary } from "../lib/model";

/** How much each question weighs. They add up to 100. */
export const WEIGHTS = { stack: 40, location: 25, remote: 20, salary: 15 };

/**
 * Ceiling for a post that rules the candidate out: it does not hire where
 * they live, or it wants them in an office and they want remote only. No
 * amount of matching stack makes up for that.
 */
export const CAP = 20;

export type Fit = "yes" | "no" | "unknown";

/** One line of the explanation, as data. `ui/label.ts` turns it into words. */
export type Reason =
  | { about: "stack"; matched: number; of: number }
  | { about: "remote"; fit: Fit; remote: Remote }
  /** `latam`: the post leaves out all of Latin America, not just one country */
  | { about: "location"; fit: Fit; latam: boolean }
  /** `stated`: the post names a salary, even if it cannot be compared */
  | { about: "salary"; fit: Fit; stated: boolean };

export interface Match {
  /** 0 to 100 */
  score: number;
  reasons: Reason[];
}

const SOUTH_AMERICA = ["LATAM", "Americas", "South America"];
const CENTRAL_AMERICA = ["LATAM", "Americas"];
const NORTH_AMERICA = ["Americas", "North America"];
const EU = ["EU", "EEA", "Europe", "EMEA"];
const EUROPE = ["Europe", "EMEA"];
const ASIA = ["Asia", "APAC"];

/**
 * The regions each country is part of, in the names `extract/location.ts`
 * gives. A post open to "LATAM" is open to someone in Peru.
 */
export const REGIONS: Record<string, string[]> = {
  Argentina: SOUTH_AMERICA,
  Bolivia: SOUTH_AMERICA,
  Brazil: SOUTH_AMERICA,
  Chile: SOUTH_AMERICA,
  Colombia: SOUTH_AMERICA,
  Ecuador: SOUTH_AMERICA,
  Paraguay: SOUTH_AMERICA,
  Peru: SOUTH_AMERICA,
  Uruguay: SOUTH_AMERICA,
  Venezuela: SOUTH_AMERICA,
  "Costa Rica": CENTRAL_AMERICA,
  "Dominican Republic": CENTRAL_AMERICA,
  Guatemala: CENTRAL_AMERICA,
  Panama: CENTRAL_AMERICA,
  Mexico: ["LATAM", "Americas", "North America"],
  US: NORTH_AMERICA,
  Canada: NORTH_AMERICA,
  Austria: EU,
  Belgium: EU,
  "Czech Republic": EU,
  Denmark: EU,
  Estonia: EU,
  Finland: EU,
  France: EU,
  Germany: EU,
  Greece: EU,
  Ireland: EU,
  Italy: EU,
  Netherlands: EU,
  Poland: EU,
  Portugal: EU,
  Romania: EU,
  Spain: EU,
  Sweden: EU,
  Norway: ["EEA", "Europe", "EMEA"],
  Switzerland: EUROPE,
  UK: EUROPE,
  Ukraine: EUROPE,
  Turkey: ["EMEA"],
  Israel: ["EMEA", "Middle East"],
  "South Africa": ["EMEA", "Africa"],
  India: ASIA,
  Pakistan: ASIA,
  Philippines: ASIA,
  Singapore: ASIA,
  Japan: ASIA,
  Australia: ["APAC"],
  "New Zealand": ["APAC"],
};

/** The countries a profile can name, in alphabetical order. */
export const COUNTRIES = Object.keys(REGIONS).sort();

const VALUE: Record<Fit, number> = { yes: 1, unknown: 0.5, no: 0 };

function locationFit(job: JobPost, country: string): Fit {
  const mine = ["Worldwide", country, ...(REGIONS[country] ?? [])];
  if (job.locations.some((place) => mine.includes(place))) return "yes";
  // No limit stated, or a list the post left open ("US + many countries"):
  // the extractor could not rule Latin America out, so nobody is ruled out.
  if (job.locations.length === 0 || job.acceptsLatam === "unknown") {
    return "unknown";
  }
  return "no";
}

// rough on purpose: a year of full-time work, the way salary sites convert
const PER_YEAR = { year: 1, month: 12, hour: 2080 };

function salaryFit(salary: Salary | undefined, wanted: Salary): Fit {
  // no exchange rates: they would need a network call or go stale
  if (!salary || salary.currency !== wanted.currency) return "unknown";
  const yearly = (amount: number, { period }: Salary) =>
    amount * PER_YEAR[period];
  const want = yearly(wanted.min ?? wanted.max ?? 0, wanted);
  if (salary.max !== undefined) {
    return yearly(salary.max, salary) >= want ? "yes" : "no";
  }
  // "from 50k" says where pay starts, not where it stops
  return yearly(salary.min ?? 0, salary) >= want ? "yes" : "unknown";
}

/**
 * How well a post fits a profile, from 0 to 100, and why.
 *
 * Each question the profile answers gets its weight: full when the post fits,
 * none when it does not, half when the post does not say. A question the
 * profile leaves open (no minimum salary, no stack, remote not required) is
 * left out, and the other weights fill the 100.
 */
export function scoreJob(job: JobPost, profile: Profile): Match {
  const reasons: Reason[] = [];
  let points = 0;
  let total = 0;
  let ruledOut = false;
  const add = (weight: number, value: number) => {
    points += weight * value;
    total += weight;
  };

  if (profile.stack.length > 0) {
    const mine = new Set(profile.stack.map((name) => name.toLowerCase()));
    const matched = job.stack.filter((name) =>
      mine.has(name.toLowerCase()),
    ).length;
    const of = job.stack.length;
    add(WEIGHTS.stack, of === 0 ? VALUE.unknown : matched / of);
    reasons.push({ about: "stack", matched, of });
  }

  if (profile.remoteOnly) {
    const fit: Fit =
      job.remote === "remote"
        ? "yes"
        : job.remote === "unknown"
          ? "unknown"
          : "no";
    add(WEIGHTS.remote, VALUE[fit]);
    reasons.push({ about: "remote", fit, remote: job.remote });
    if (fit === "no") ruledOut = true;
  }

  const location = locationFit(job, profile.country);
  add(WEIGHTS.location, VALUE[location]);
  reasons.push({
    about: "location",
    fit: location,
    latam:
      location === "no" &&
      job.acceptsLatam === false &&
      (REGIONS[profile.country] ?? []).includes("LATAM"),
  });
  if (location === "no") ruledOut = true;

  if (profile.minSalary) {
    const fit = salaryFit(job.salary, profile.minSalary);
    add(WEIGHTS.salary, VALUE[fit]);
    reasons.push({ about: "salary", fit, stated: job.salary !== undefined });
  }

  const score = Math.round((100 * points) / total);
  return { score: ruledOut ? Math.min(score, CAP) : score, reasons };
}
