import { afterEach, describe, expect, it, vi } from "vitest";
import { fillJob, MODEL } from "../../src/lib/claude";
import type { JobPost } from "../../src/lib/model";

const job: JobPost = {
  id: "1",
  url: "https://example.com/1",
  source: "hackernews",
  company: "Acme",
  stack: ["Go"],
  remote: "unknown",
  locations: [],
  acceptsLatam: "unknown",
  capturedAt: "2026-11-28T12:00:00.000Z",
};
const TEXT = "Acme | Engineer\n\nPay is one hundred and twenty grand.";
const on = { enabled: true, apiKey: "sk-ant-test" };

/** What the API sends back for a finished message. */
const message = (text: string, stop_reason = "end_turn") => ({
  id: "msg_1",
  type: "message",
  role: "assistant",
  model: MODEL,
  content: text ? [{ type: "text", text }] : [],
  stop_reason,
  stop_sequence: null,
  usage: { input_tokens: 10, output_tokens: 10 },
});

const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), {
    status,
    headers: { "content-type": "application/json" },
  });

/** Replaces the network with one canned answer and records what was sent. */
function network(answer: () => Response | Promise<Response>) {
  const fetch = vi.fn(async (_url: unknown, _init?: RequestInit) => answer());
  vi.stubGlobal("fetch", fetch);
  return fetch;
}

afterEach(() => vi.unstubAllGlobals());

describe("fillJob with the AI off", () => {
  it("sends nothing and says it is off", async () => {
    const fetch = network(() => json(message("{}")));
    for (const settings of [
      undefined,
      { enabled: false, apiKey: "sk-ant-test" },
      { enabled: true, apiKey: "" },
    ]) {
      expect(await fillJob(settings, job, TEXT)).toEqual({ error: "off" });
    }
    expect(fetch).not.toHaveBeenCalled();
  });
});

describe("fillJob", () => {
  it("sends one post to the API with the user's key, and nothing else", async () => {
    const fetch = network(() =>
      json(
        message(
          JSON.stringify({
            salary: "$120,000 USD per year",
            remote: null,
            location: null,
          }),
        ),
      ),
    );
    const result = await fillJob(on, job, TEXT);

    expect(fetch).toHaveBeenCalledTimes(1);
    const [url, init] = fetch.mock.calls[0] ?? [];
    expect(String(url)).toBe("https://api.anthropic.com/v1/messages");
    const headers = new Headers(init?.headers);
    // which of the two headers carries the key is the SDK's business
    expect(headers.get("x-api-key") ?? headers.get("authorization")).toContain(
      "sk-ant-test",
    );
    // without this header the API refuses a request made from a browser
    expect(headers.get("anthropic-dangerous-direct-browser-access")).toBe(
      "true",
    );

    const body = JSON.parse(String(init?.body));
    expect(Object.keys(body).sort()).toEqual([
      "max_tokens",
      "messages",
      "model",
      "output_config",
      "system",
    ]);
    expect(body.model).toBe(MODEL);
    expect(body.messages).toEqual([{ role: "user", content: TEXT }]);
    expect(body.output_config.effort).toBe("low");
    expect(body.output_config.format.type).toBe("json_schema");
    // the key travels in a header, never in the text the model reads
    expect(String(init?.body)).not.toContain("sk-ant-test");

    expect(result).toEqual({
      job: {
        ...job,
        salary: {
          min: 120000,
          max: 120000,
          currency: "USD",
          period: "year",
          raw: "$120,000 USD per year",
        },
        fromAi: ["salary"],
      },
    });
  });

  it("takes a refusal, a cut-off answer and a wrong shape as nothing found", async () => {
    for (const answer of [
      message("", "refusal"),
      message('{"salary": "$120,0', "max_tokens"),
      message(JSON.stringify({ salary: 120000, remote: null, location: null })),
      message("I could not find a salary."),
    ]) {
      network(() => json(answer));
      expect(await fillJob(on, job, TEXT), JSON.stringify(answer)).toEqual({
        job: { ...job, fromAi: [] },
      });
    }
  });

  it("names the failure, and does not try twice", async () => {
    const error = (type: string) => ({
      type: "error",
      error: { type, message: "no" },
    });
    const cases: [() => Response | Promise<Response>, string][] = [
      [() => json(error("authentication_error"), 401), "auth"],
      [() => json(error("permission_error"), 403), "auth"],
      [() => json(error("rate_limit_error"), 429), "rate"],
      [() => json(error("overloaded_error"), 529), "api"],
      [() => json(error("invalid_request_error"), 400), "api"],
      [() => Promise.reject(new TypeError("Failed to fetch")), "network"],
    ];
    for (const [answer, kind] of cases) {
      const fetch = network(answer);
      expect(await fillJob(on, job, TEXT), kind).toEqual({ error: kind });
      expect(fetch, kind).toHaveBeenCalledTimes(1);
    }
  });
});
