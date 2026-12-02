/** The day the rates below were published. */
export const RATES_DATE = "2026-12-02";

/**
 * How much of each currency one euro buys: the European Central Bank's
 * reference rates. Written down and not fetched, because the extension makes
 * no requests; `score.ts` leaves room for them going stale. The bank publishes
 * none for ARS, CLP, COP and PEN, so those are not converted.
 */
export const RATES: Record<string, number> = {
  EUR: 1,
  USD: 1.0856,
  GBP: 0.83385,
  CAD: 1.5477,
  AUD: 1.6386,
  NZD: 2.0022,
  CHF: 0.9223,
  SEK: 11.228,
  NOK: 10.684,
  DKK: 7.4734,
  PLN: 4.4228,
  BRL: 6.0715,
  MXN: 21.2887,
  INR: 100.949,
  SGD: 1.4055,
  JPY: 175.17,
  ILS: 3.5439,
};
