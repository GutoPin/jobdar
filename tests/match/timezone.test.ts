import { describe, expect, it } from "vitest";
import { hoursApart } from "../../src/match/timezone";

describe("hoursApart", () => {
  const cases: [post: string, mine: string, hours: number | undefined][] = [
    ["EST", "America/Lima", 0],
    ["EST", "America/Argentina/Buenos_Aires", 2],
    ["CET", "America/Lima", 6],
    ["Pacific Time", "America/Bogota", 3],
    ["US/EST", "America/Lima", 0],
    // inside a range there is no distance; outside, it is to the near end
    ["GMT-8 to GMT+2", "America/Lima", 0],
    ["PT to ET", "America/Argentina/Buenos_Aires", 2],
    ["U.S. Eastern/Central Time", "America/Lima", 0],
    ["UTC+5:30", "America/Lima", 10.5],
    ["UTC−3", "America/Lima", 2],
    // the post's own margin counts
    ["EST ±3h", "Europe/London", 2],
    ["CET +/- 2 hours", "America/Argentina/Buenos_Aires", 2],
    // a city, or an area
    ["Berlin timezone", "America/Argentina/Buenos_Aires", 4],
    ["US time zones", "America/Lima", 0],
    ["European time zones", "America/Lima", 5],
    // across the date line the short way round
    ["JST", "America/Los_Angeles", 7],
    // not known, or several things: no guess
    ["IST", "America/Lima", undefined],
    ["Gotham timezone", "America/Lima", undefined],
    ["EST", "Mars/Olympus", undefined],
  ];
  it.each(cases)("%s from %s", (post, mine, hours) => {
    expect(hoursApart(post, mine)).toBe(hours);
  });
});
