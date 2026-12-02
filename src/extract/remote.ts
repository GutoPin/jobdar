import type { Remote } from "../lib/model";

// remote sensing is not remote work
const REMOTE_TECH =
  /remote[ -](?:sensing|control|monitoring|patient|access|desktop|sensor|server|device|procedure)s?/gi;
const NO_REMOTE =
  /\b(?:no|not|non)[ -](?:an? |fully )?remote\b|\bremote(?: work| option| position)?s? (?:is|are) not\b/gi;
const PART_REMOTE =
  /\b(?:part(?:ly|ial|ially)?|hybrid)[ -]remote\b|\bremote[ -]hybrid\b/i;
const REMOTE =
  /\bremote(?:ly)?\b|\bremoto\b|\bwork(?:ing)? from (?:home|anywhere)\b|\bWFH\b|\bteletrabajo\b/i;
const HYBRID = /\bhybrid\b|\bh[ií]brido\b/i;
const ONSITE =
  /\bon[- ]?site\b|\bin[- ]office\b|\bin[- ]person\b|\bpresencial\b|\boffice[- ]based\b/i;
const DAYS_IN_OFFICE =
  /(\d)(?:\s?[-–]\s?(\d))?\+?\s?(?:x|days?|d[ií]as?)\s?(?:(?:\/|per|a|each)\s?(?:week|wk|semana)\s?)?(?:in|at|on|en)[ -]?(?:the |la )?(?:office|oficina|site)/i;
const ONSITE_DAYS =
  /\bon[- ]?site\s(\d)(?:\s?[-–]\s?(\d))?\+?\s?(?:x|days?)\s?(?:\/|per|a|each)\s?(?:week|wk)/i;

function classify(text: string): Remote {
  const withoutTech = text.replace(REMOTE_TECH, " ");
  const rest = withoutTech.replace(NO_REMOTE, " ");
  const refusesRemote = rest !== withoutTech;

  if (PART_REMOTE.test(rest)) return "hybrid";
  if (REMOTE.test(rest)) return "remote";
  if (HYBRID.test(rest)) return "hybrid";

  const days = DAYS_IN_OFFICE.exec(rest) ?? ONSITE_DAYS.exec(rest);
  if (days && Number(days[2] ?? days[1]) < 5) return "hybrid";
  if (days || refusesRemote || ONSITE.test(rest)) return "onsite";
  return "unknown";
}

export function extractRemote(text: string): Remote {
  const firstLine = text.split("\n", 1)[0] ?? "";
  const fromFirstLine = classify(firstLine);
  return fromFirstLine === "unknown" ? classify(text) : fromFirstLine;
}
