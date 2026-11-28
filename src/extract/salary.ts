import type { Salary } from "../lib/model";

const SYMBOLS: Record<string, string> = {
  US$: "USD",
  CA$: "CAD",
  C$: "CAD",
  AU$: "AUD",
  A$: "AUD",
  NZ$: "NZD",
  S$: "SGD",
  R$: "BRL",
  $: "USD",
  "€": "EUR",
  "£": "GBP",
  "₹": "INR",
};

const CODE =
  "USD|EUR|GBP|CAD|AUD|NZD|CHF|SEK|NOK|DKK|PLN|BRL|MXN|ARS|COP|CLP|PEN|INR|SGD|JPY|ILS";
/** The currency codes a salary can be read in, for the profile form. */
export const CURRENCIES = CODE.split("|");
const SYMBOL = String.raw`(?:US|CA|C|AU|A|NZ|S|R)?\$|€|£|₹`;
// 120,000 and 120.000 are thousands, with or without cents; 1.5 is a decimal
const NUMBER = String.raw`\d{1,3}(?:[.,]\d{3})+(?:[.,]\d{2})?(?!\d)|\d+(?:\.\d+)?`;
const UNIT = "k|mm?|bn?|million|billion";

/** One end of a range: currency before, number, k, currency after. */
const end = (n: 1 | 2) =>
  `(?:(?<code${n}>${CODE})\\s?)?(?<symbol${n}>${SYMBOL})?\\s?` +
  `(?<number${n}>${NUMBER})(?:\\s?(?<unit${n}>${UNIT})(?![a-z]))?` +
  `(?:\\s?(?<after${n}>€|£))?`;

const MONEY = new RegExp(
  String.raw`(?<bound>from|starting at|desde|up to|hasta|<)?\s*~?\s*` +
    end(1) +
    String.raw`(?:(?:\s*[-–—−]\s*|\s+(?:to|a)\s+)` +
    end(2) +
    String.raw`)?(?<plus>\+)?(?:\s?(?<code3>${CODE})\b)?` +
    String.raw`(?<period>\s?(?:\/|per\s|an?\s)\s?(?:hr|hour|h|mo|month|mes|yr|year|annum|año|y)\b` +
    String.raw`|\s(?:hourly|monthly|annually|yearly|mensual(?:es)?|al mes|por mes|por hora|al año|anual(?:es)?)\b)?`,
  "gid",
);

const HOUR = /h|hora/i;
const MONTH = /mo|mes|mensual/i;

// money that is not pay, recognised by the words right before or right after
const NOT_PAY_BEFORE =
  /(?:bonus|stipend|budget|allowance|funding|raised?|valuation|revenue|grant|prize|worth|size|HRA|HSA|FSA|match|reimbursement|contribution|coverage|benefit)\s*(?:of|is|was|:|-|–|up to|over|at)?\s*\(?\s*(?:an?\s+|about\s+)?$/i;
const NOT_PAY_AFTER =
  /^\s*(?:sign(?:ing|-on)?[ -]bonus|bonus|stipend|budget|allowance|relocation|in funding|funding|seed|series\b|round|raised|valuation|grant|arr\b|mrr\b|revenue|home office|learning|equipment|referral)/i;

const LIMITS = {
  hour: [5, 1_000],
  month: [300, 100_000],
  year: [10_000, 3_000_000],
} as const;

function toNumber(text: string): number {
  const [, thousands, cents = "0"] =
    /^(\d{1,3}(?:[.,]\d{3})+)(?:[.,](\d{2}))?$/.exec(text) ?? [];
  return thousands
    ? Number(`${thousands.replace(/[.,]/g, "")}.${cents}`)
    : Number(text);
}

/** First salary the text states with an explicit currency, if any. */
export function extractSalary(text: string): Salary | undefined {
  for (const match of text.matchAll(MONEY)) {
    const g = match.groups ?? {};
    const at = match.indices?.groups ?? {};
    const units = [g.unit1, g.unit2].map((unit) => unit?.toLowerCase());
    // millions and billions are funding or revenue, never pay
    if (units.some((unit) => unit && unit !== "k")) continue;

    let first = toNumber(g.number1 ?? "");
    let second = g.number2 === undefined ? undefined : toNumber(g.number2);
    let start = match.index;
    let stop = start + match[0].length;
    let bound = g.bound?.toLowerCase();
    let plus = g.plus !== undefined;
    let period = g.period;

    const k1 = units[0] === "k";
    const k2 = units[1] === "k";
    if (k1) first *= 1000;
    if (second !== undefined && k2) second *= 1000;
    // "$100–140k" and "€80k–110": the k belongs to both ends
    if (second !== undefined && k1 !== k2) {
      if (k2 && first < 1000) first *= 1000;
      if (k1 && second < 1000) second *= 1000;
    }

    const firstHasCurrency = Boolean(g.code1 || g.symbol1 || g.after1);
    const secondHasCurrency = Boolean(g.code2 || g.symbol2 || g.after2);
    if (second !== undefined && !firstHasCurrency && !k1 && secondHasCurrency) {
      // "Engineer 2 - $150k": the first number is not part of the amount
      first = second;
      second = undefined;
      bound = undefined;
      start = (at.code2 ?? at.symbol2 ?? at.number2)?.[0] ?? start;
    } else if (second !== undefined && second < first) {
      // "$150k - 2 roles": the second number is not part of the amount
      second = undefined;
      plus = false;
      period = undefined;
      stop = (at.after1 ?? at.unit1 ?? at.number1)?.[1] ?? stop;
    }

    const symbol = (
      g.symbol1 ??
      g.symbol2 ??
      g.after1 ??
      g.after2
    )?.toUpperCase();
    const currency = (
      g.code3 ??
      g.code1 ??
      g.code2 ??
      (symbol ? SYMBOLS[symbol] : undefined)
    )?.toUpperCase();
    if (!currency) continue;

    if (NOT_PAY_BEFORE.test(text.slice(Math.max(0, start - 30), start))) {
      continue;
    }
    if (NOT_PAY_AFTER.test(text.slice(stop, stop + 30))) continue;

    const top = second ?? first;
    let per: Salary["period"];
    // month goes first: "month" has an h in it
    if (period)
      per = MONTH.test(period) ? "month" : HOUR.test(period) ? "hour" : "year";
    else if (top >= LIMITS.year[0]) per = "year";
    // a small amount with no period could be anything
    else continue;

    const [low, high] = LIMITS[per];
    if (first < low || top > high) continue;

    const raw = text.slice(start, stop).trim();
    if (second !== undefined) {
      return { min: first, max: second, currency, period: per, raw };
    }
    if (bound === "up to" || bound === "hasta" || bound === "<") {
      return { max: first, currency, period: per, raw };
    }
    if (bound || plus) return { min: first, currency, period: per, raw };
    return { min: first, max: first, currency, period: per, raw };
  }
  return undefined;
}
