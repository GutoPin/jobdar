import type { Remote } from "../lib/model";
import { CITIES, US_STATE } from "./cities";
import { extractRemote } from "./remote";

export interface LocationInfo {
  /** countries or regions the role is limited to, in order of appearance */
  locations: string[];
  timezone?: string;
  /** false only when every stated limit leaves Latin America out */
  acceptsLatam: boolean | "unknown";
}

interface Place {
  name: string;
  source: string;
  /** an abbreviation that only counts in capitals, so "us" is not the US */
  upper?: boolean;
  /** a place a candidate in Latin America is inside of */
  latam?: boolean;
  /** a city or a US state: it says where an office is, seldom who may apply */
  city?: boolean;
}

// not \b at the end: it does not see the "ú" of "Perú" as a letter
const word = (text: string) => String.raw`\b(?:${text})(?![\wÀ-ÿ])`;
const country = (name: string, alt = name): Place => ({
  name,
  source: word(alt),
});
const latam = (name: string, alt = name): Place => ({
  name,
  source: word(alt),
  latam: true,
});

// order matters where one name starts like another ("Asia-Pacific", "Asia")
const COUNTRIES: Place[] = [
  { name: "US", source: String.raw`\bU\.S\.(?:A\.?)?|\bUSA?\b`, upper: true },
  country("US", "United States(?: of America)?"),
  { name: "UK", source: String.raw`\bU\.K\.|\bUK\b`, upper: true },
  country("UK", "United Kingdom|(?:Great )?Britain"),
  { name: "EU", source: word("EU"), upper: true },
  country("EU", "European Union"),
  { name: "EEA", source: word("EEA"), upper: true },
  { name: "EMEA", source: word("EMEA"), upper: true },
  country("APAC", "APAC|Asia[- ]Pacific"),
  latam("LATAM", "LATAM|Latin America|Latinoam[eé]rica|Am[eé]rica Latina"),
  latam(
    "Americas",
    String.raw`(?:the )?Americas|North (?:and|&|\/) South America`,
  ),
  { name: "Americas", source: word("AMER"), upper: true, latam: true },
  country("North America"),
  { name: "North America", source: word("NA"), upper: true },
  latam("South America", "South America|Sudam[eé]rica"),
  country("Europe"),
  country("Africa"),
  country("Asia"),
  country("Middle East"),
  latam(
    "Worldwide",
    String.raw`world[- ]?wide|global(?:ly)?|anywhere\b(?! (?:in|within)\b)|world|any country`,
  ),
  country("Canada"),
  { name: "Canada", source: word("CAN"), upper: true },
  latam("Mexico", "M[eé]xico"),
  latam("Brazil", "Bra[sz]il"),
  latam("Argentina"),
  latam("Colombia"),
  latam("Chile"),
  latam("Peru", "Per[uú]"),
  latam("Uruguay"),
  latam("Paraguay"),
  latam("Bolivia"),
  latam("Ecuador"),
  latam("Venezuela"),
  latam("Costa Rica"),
  latam("Panama", "Panam[aá]"),
  latam("Guatemala"),
  latam("Dominican Republic"),
  country("Germany"),
  country("France"),
  country("Spain", "Spain|España"),
  country("Portugal"),
  country("Netherlands"),
  country("Belgium"),
  country("Ireland"),
  country("Poland"),
  country("Sweden"),
  country("Norway"),
  country("Denmark"),
  country("Finland"),
  country("Switzerland"),
  country("Austria"),
  country("Italy"),
  country("Greece"),
  country("Czech Republic", "Czech Republic|Czechia"),
  country("Romania"),
  country("Estonia"),
  country("Ukraine"),
  country("Turkey"),
  country("Israel"),
  country("India"),
  country("Pakistan"),
  country("Philippines"),
  country("Singapore"),
  country("Japan"),
  country("Australia"),
  country("New Zealand"),
  country("South Africa"),
];

// cities go first: "Mexico City" and "New Mexico" both hold "Mexico". The code
// after one ("Toronto, CA") belongs to it and is no place of its own.
const PLACES: Place[] = [
  ...Object.entries(CITIES).map(([name, names]) => ({
    name,
    source: String.raw`${word(names)}(?:,? [A-Z]{2}\b)?`,
    latam: COUNTRIES.some((place) => place.name === name && place.latam),
    city: true,
  })),
  { name: "US", source: US_STATE, upper: true, city: true },
  ...COUNTRIES,
];

const PLACE = new RegExp(PLACES.map((p) => `(${p.source})`).join("|"), "gi");

interface Found {
  name: string;
  start: number;
  end: number;
  latam: boolean;
  city: boolean;
}

function findPlaces(text: string, base = 0): Found[] {
  const found: Found[] = [];
  for (const match of text.matchAll(PLACE)) {
    const place = PLACES[match.slice(1).findIndex((g) => g !== undefined)];
    if (!place) continue;
    if (place.upper && match[0] !== match[0].toUpperCase()) continue;
    if (place.city && /^\p{Ll}/u.test(match[0])) continue;
    found.push({
      name: place.name,
      start: base + match.index,
      end: base + match.index + match[0].length,
      latam: place.latam === true,
      city: place.city === true,
    });
  }
  return found;
}

const BETWEEN_ITEMS = /^\s*(?:,|\/|&|\+|and|or|,\s*(?:and|or))\s*(?:the\s+)?$/i;

/** The run of places that ends right where `gapToEnd` allows. */
function placesBefore(text: string, base: number, gapToEnd: RegExp): Found[] {
  const places = findPlaces(text, base);
  const run: Found[] = [];
  let next = base + text.length;
  let gap = gapToEnd;
  for (const place of places.reverse()) {
    if (!gap.test(text.slice(place.end - base, next - base))) break;
    run.unshift(place);
    next = place.start;
    gap = BETWEEN_ITEMS;
  }
  return run;
}

/** The run of places that starts right at the beginning of the text. */
function placesAfter(text: string, base: number): Found[] {
  const run: Found[] = [];
  let previous = base;
  let gap = /^\s*(?:the\s+)?$/i;
  for (const place of findPlaces(text, base)) {
    if (!gap.test(text.slice(previous - base, place.start - base))) break;
    run.push(place);
    previous = place.end;
    gap = BETWEEN_ITEMS;
  }
  return run;
}

/** Places that start within `reach` characters, and the list they begin. */
function placesNear(text: string, base: number, reach: number): Found[] {
  const run: Found[] = [];
  let previous = base;
  for (const place of findPlaces(text, base)) {
    const continuesList =
      run.length > 0 &&
      BETWEEN_ITEMS.test(text.slice(previous - base, place.start - base));
    if (place.start - base >= reach && !continuesList) break;
    run.push(place);
    previous = place.end;
  }
  return run;
}

const ZONE = "E[SD]T|C[SD]T|M[SD]T|P[SD]T|GMT|UTC|CES?T|EET|BST|IST|AEST|JST";
const OFFSET = String.raw`(?:UTC|GMT)\s?[+\-−–]\s?\d{1,2}(?::\d{2})?`;
const AREA = "Eastern|Central|Mountain|Pacific";
const NOT_A_PLACE =
  "Any|All|The|Your|Our|Same|Multiple|Different|Flexible|Local|This|That|Their|Most|Which|What|One|Two|Each|Preferred|Working|Company|Team|Home|Similar|Compatible|Overlapping|Core|Business|Major|Other|Some|No|In|Across|Various|Several";

// most specific first; the first one that matches is the answer
const TIMEZONES = [
  String.raw`\b${OFFSET}(?:\s?(?:to|through|[-–])\s?${OFFSET})?`,
  String.raw`\b(?:${ZONE})\s?(?:±|\+\/-|\+-)\s?\d{1,2}\s?(?:hours?|hrs?|h)?\b`,
  String.raw`\b(?:(?:US|U\.S\.)\s)?(?:${AREA})(?:\s?(?:\/|or|and|to)\s?(?:${AREA}))*\s(?:Standard\s|Daylight\s)?[Tt]ime\b`,
  String.raw`(?<!Middle\s)\b(?!(?:${NOT_A_PLACE})\b)[A-Z][A-Za-z.]*(?:\s?\/\s?[A-Z][A-Za-z.]*)?\s(?:[Tt]ime\s?[Zz]ones?|TIME\s?ZONES?)\b`,
  String.raw`\b[PMCE]T\s?(?:to|[-–/])\s?[PMCE]T\b`,
  // "US/EST hours": the country names the clock, not where you must live
  String.raw`\b(?:US|U\.S\.|UK|EU)\s?\/\s?(?:${ZONE})\b`,
  String.raw`\b(?:${ZONE})\b`,
].map((source) => new RegExp(source, "g"));

const MODE =
  /remote|remoto|hybrid|h[ií]brido|on[- ]?site|in[- ]office|in[- ]person|presencial/gi;
const OPEN_LIST =
  /\b(?:many|multiple|other|several|more|various|select) countries\b|\band more\b|\betc\b/i;
const ONLY_SEPARATORS = /^(?:[\s,/&+()-]|\b(?:and|or|only|based|the)\b)*$/i;
// words that turn "where the company is" into "where you must be"
const REQUIREMENT =
  /\bonly (?:hiring|hire|considering|accepting|open to)\b[^.\n|]{0,40}?\b(?:in|from|within)\s|\b(?:authori[sz]ed|eligible|right|permission|allowed|able) to work in\s|\b(?:must|need to|should|have to|candidates?|applicants?)\s(?:must\s|should\s|need to\s)?(?:be\s|currently\s)?(?:reside|live|located|based|residing|living)\s(?:in|within)\s/gi;
const STATUS = /^\s(?:citizen|work authori[sz]ation|resident|national|person)/i;

/**
 * Where a candidate has to be, and the time zone the post asks for.
 *
 * A country only counts when the post ties it to the role: next to the word
 * remote, as a header field of its own, or in a sentence about who may apply.
 * A country that merely appears in the company description does not count.
 */
export function extractLocation(
  text: string,
  remote: Remote = extractRemote(text),
): LocationInfo {
  let timezone: string | undefined;
  let masked = text;
  for (const zone of TIMEZONES) {
    timezone ??= zone.exec(masked)?.[0].replace(/\s+/g, " ");
    zone.lastIndex = 0;
    // "US time zones" is a schedule, not a place: hide it from the place search
    masked = masked.replace(zone, (found) => " ".repeat(found.length));
  }

  const found: Found[] = [];
  let open = false;
  const firstLineEnd = masked.includes("\n")
    ? masked.indexOf("\n")
    : masked.length;
  const firstLine = masked.slice(0, firstLineEnd);

  for (const mode of masked.matchAll(MODE)) {
    const end = mode.index + mode[0].length;
    const rest = masked.slice(end, end + 140);
    // "Remote (US, Canada)" lists the places inside the brackets. Without
    // brackets a place has to start within a few words, and its list may go on.
    const bracket = /^\s*\(([^)|\n]{0,120})/.exec(rest)?.[1];
    const window =
      bracket ?? /^(?:(?!\.\s|\.$)[^|\n(;])*/.exec(rest)?.[0] ?? "";
    const reach = bracket === undefined ? 30 : window.length;
    found.push(...placesNear(window, end + rest.indexOf(window), reach));
    if (OPEN_LIST.test(window)) open = true;

    // "US Remote", "Switzerland, EU (Remote)"
    const before = masked.slice(Math.max(0, mode.index - 60), mode.index);
    const cut = Math.max(before.lastIndexOf("|"), before.lastIndexOf("\n")) + 1;
    found.push(
      ...placesBefore(
        before.slice(cut),
        mode.index - before.length + cut,
        /^\s*(?:-\s*)?(?:based\s+)?(?:fully\s+|100%\s+)?\(?\s*$/i,
      ),
    );
  }

  // a header field that holds nothing but places: "Remote | EMEA, North America"
  let offset = 0;
  for (const [index, field] of firstLine.split("|").entries()) {
    const places = findPlaces(field, offset);
    const leftover = places.reduceRight(
      (rest, p) => rest.slice(0, p.start - offset) + rest.slice(p.end - offset),
      field,
    );
    if (index > 0 && places.length > 0 && ONLY_SEPARATORS.test(leftover)) {
      // "Berlin, Germany" is one place, and it is as weak as its city
      if (!places.some((place) => place.city)) found.push(...places);
    }
    offset += field.length + 1;
  }

  // for an office job the header names where the office is; no office is
  // "worldwide", so that word there belongs to a title: "Global Demo Engineer"
  if (remote === "onsite" || remote === "hybrid") {
    found.push(
      ...findPlaces(firstLine)
        .filter(({ name }) => name !== "Worldwide")
        // the first field is the company: "Boston Scientific"
        .filter((place) => !place.city || place.start > firstLine.indexOf("|"))
        .map((place) => ({ ...place, city: false })),
    );
  }

  for (const phrase of masked.matchAll(REQUIREMENT)) {
    const from = phrase.index + phrase[0].length;
    // "must reside in Texas": here a state or a city is a limit like any other
    const places = placesAfter(masked.slice(from, from + 80), from);
    found.push(...places.map((place) => ({ ...place, city: false })));
  }

  for (const place of findPlaces(masked)) {
    const after = masked.slice(place.end, place.end + 24);
    if (STATUS.test(after)) found.push(place);
    if (/^[- ]only\b/i.test(after)) {
      const from = Math.max(0, place.end - 60);
      found.push(...placesBefore(masked.slice(from, place.end), from, /^$/));
    }
  }

  // The header is where a post, or a job board's own location field, says
  // where the role is. When it names a place, the body cannot widen it: a
  // company's standard paragraph ("we hire globally") is not about this role.
  // A city next to "remote" may only be where the company is: no limit.
  const limits = found.filter((place) => !place.city);
  const inHeader = limits.filter((place) => place.start < firstLineEnd);
  const stated = inHeader.length > 0 ? inHeader : limits;
  const byPosition = stated.sort((a, b) => a.start - b.start);
  const locations = [...new Set(byPosition.map((p) => p.name))];
  const acceptsLatam = byPosition.some((p) => p.latam)
    ? true
    : // "US + many countries" leaves the list open, and Mexico is in North
      // America, so neither rules Latin America out
      open || locations.every((name) => name === "North America")
      ? "unknown"
      : false;

  return timezone
    ? { locations, timezone, acceptsLatam }
    : { locations, acceptsLatam };
}
