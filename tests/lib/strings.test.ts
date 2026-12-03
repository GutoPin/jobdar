import { describe, expect, it } from "vitest";
import { pick } from "../../src/lib/strings";
import { en } from "../../src/lib/strings/en";
import { es } from "../../src/lib/strings/es";

describe("the language of the interface", () => {
  it("is Spanish in any Spanish, and English elsewhere", () => {
    expect(pick("es")).toBe(es);
    expect(pick("es-419")).toBe(es);
    expect(pick("ES-pe")).toBe(es);
    expect(pick("en-US")).toBe(en);
    expect(pick("est")).toBe(en);
    expect(pick("pt-BR")).toBe(en);
  });

  it("has no empty text in either", () => {
    const walk = (value: unknown, path = ""): string[] =>
      typeof value === "string"
        ? value === "" && path !== ".remote.unknown"
          ? [path]
          : []
        : typeof value === "object" && value
          ? Object.entries(value).flatMap(([k, v]) => walk(v, `${path}.${k}`))
          : [];
    expect([...walk(es), ...walk(en)]).toEqual([]);
  });
});
