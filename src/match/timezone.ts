/** Hours from UTC, winter time. "IST" is left out: India, Israel or Ireland. */
const OFFSETS: Record<string, number> = {
  PT: -8,
  PST: -8,
  PDT: -7,
  PACIFIC: -8,
  MT: -7,
  MST: -7,
  MDT: -6,
  MOUNTAIN: -7,
  CT: -6,
  CST: -6,
  CDT: -5,
  CENTRAL: -6,
  ET: -5,
  EST: -5,
  EDT: -4,
  EASTERN: -5,
  UTC: 0,
  GMT: 0,
  BST: 1,
  CET: 1,
  CEST: 2,
  EET: 2,
  AEST: 10,
  JST: 9,
};

const AREAS: [RegExp, low: number, high: number][] = [
  [/\b(?:US|U\.S\.|American?) time ?zones?/i, -8, -5],
  [/\b(?:EU|Europe|European) time ?zones?/i, 0, 2],
  [/\b(?:LATAM|Americas) time ?zones?/i, -8, -3],
];

// a fixed winter day, so the answer does not change with the calendar; it can
// be an hour off in summer, which is less than the margin in score.ts
const DAY = new Date("2026-01-15T12:00:00Z");

/** Hours from UTC of "America/Lima"; undefined when there is no such zone. */
function offsetOf(zone: string): number | undefined {
  try {
    const name = new Intl.DateTimeFormat("en", {
      timeZone: zone,
      timeZoneName: "longOffset",
    })
      .formatToParts(DAY)
      .find(({ type }) => type === "timeZoneName")?.value;
    const [, sign, hours, minutes] =
      /^GMT(?:([+-])(\d{2}):(\d{2}))?/.exec(name ?? "") ?? [];
    const size = Number(hours ?? 0) + Number(minutes ?? 0) / 60;
    return sign === "-" ? -size : size;
  } catch {
    // an unknown name throws
    return undefined;
  }
}

/** The lowest and highest offset a post's time zone can mean. */
function range(text: string): [low: number, high: number] | undefined {
  for (const [area, low, high] of AREAS)
    if (area.test(text)) return [low, high];

  const city = /^(.+?) time ?zones?$/i.exec(text)?.[1];
  if (city) {
    const ending = `/${city.trim().replace(/\s/g, "_")}`;
    const zone = Intl.supportedValuesOf("timeZone").find((name) =>
      name.endsWith(ending),
    );
    const offset = zone && offsetOf(zone);
    if (typeof offset === "number") return [offset, offset];
  }

  const margin = Number(/(?:±|\+\/-|\+-)\s?(\d{1,2})/.exec(text)?.[1] ?? 0);
  const found: number[] = [];
  const named = text.replace(
    /(?:UTC|GMT)\s?([+\-−–])\s?(\d{1,2})(?::(\d{2}))?/g,
    (_, sign, hours, minutes) => {
      const size = Number(hours) + Number(minutes ?? 0) / 60;
      found.push(sign === "+" ? size : -size);
      return "";
    },
  );
  for (const [word] of named.matchAll(/[A-Za-z]+/g)) {
    const offset = OFFSETS[word.toUpperCase()];
    if (offset !== undefined) found.push(offset);
  }
  if (found.length === 0) return undefined;
  return [Math.min(...found) - margin, Math.max(...found) + margin];
}

/**
 * How many hours lie between the time zone a post names ("EST ±3h", "Berlin
 * timezone") and the candidate's own ("America/Lima"). Zero inside the post's
 * range; undefined when either cannot be placed.
 */
export function hoursApart(post: string, mine: string): number | undefined {
  const theirs = range(post);
  const offset = offsetOf(mine);
  if (!theirs || offset === undefined) return undefined;
  const [low, high] = theirs;
  const gap = (at: number) => Math.max(low - at, at - high, 0);
  // 23 hours behind is one hour ahead
  return Math.min(gap(offset), gap(offset + 24), gap(offset - 24));
}
