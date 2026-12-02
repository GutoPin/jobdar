import { readFileSync } from "node:fs";
import type { BrowserContext, Request, Route } from "@playwright/test";
import type { browser } from "wxt/browser";
import { expect, HIRING, openPopupOver, test } from "./extension";

// the extension API, as the extension's pages see it
declare const chrome: typeof browser;

const KEY = "sk-ant-test-key";

/** What the API sends back for a finished message. */
const reply = (answer: object) => ({
  status: 200,
  contentType: "application/json",
  body: JSON.stringify({
    id: "msg_1",
    type: "message",
    role: "assistant",
    model: "claude-opus-5-5",
    content: [{ type: "text", text: JSON.stringify(answer) }],
    stop_reason: "end_turn",
    stop_sequence: null,
    usage: { input_tokens: 1, output_tokens: 1 },
  }),
});
const NOTHING = { salary: null, remote: null, location: null };

/** Stands in for the API: records each request and answers with `next()`. */
async function fakeApi(context: BrowserContext, next: () => object) {
  const requests: Request[] = [];
  await context.route("https://api.anthropic.com/**", (route: Route) => {
    requests.push(route.request());
    return route.fulfill(next());
  });
  return requests;
}

async function switchAiOn(context: BrowserContext, extension: string) {
  const options = await context.newPage();
  await options.goto(`${extension}/options.html`);
  const form = options.getByRole("form", { name: "IA opcional" });
  // off until the user says otherwise
  await expect(
    form.getByLabel("Usar IA para completar lo que falte"),
  ).not.toBeChecked();
  await form.getByLabel("Usar IA para completar lo que falte").check();
  await form.getByLabel("API key de Anthropic").fill(KEY);
  await form.getByRole("button", { name: "Guardar ajustes de IA" }).click();
  await expect(form.getByRole("status")).toHaveText(/Ajustes guardados/);
  return options;
}

test("the script that runs inside web pages holds no API client", () => {
  // the key and the code that uses it stay in the background
  for (const build of ["chrome-mv3", "firefox-mv3"]) {
    const script = readFileSync(
      new URL(
        `../.output/${build}/content-scripts/content.js`,
        import.meta.url,
      ),
      "utf8",
    );
    expect(script, build).not.toContain("anthropic");
    const background = readFileSync(
      new URL(`../.output/${build}/background.js`, import.meta.url),
      "utf8",
    );
    expect(background, build).toContain("api.anthropic.com");
  }
});

test("with the AI off nothing is offered and nothing is sent", async ({
  context,
  extension,
}) => {
  const requests = await fakeApi(context, () => reply(NOTHING));
  const thread = await context.newPage();
  await thread.goto(HIRING);
  await expect(thread.locator("[data-jobdar]")).toHaveCount(16);
  await expect(thread.locator("[data-jobdar] .ai")).toHaveCount(0);

  // everything else the extension does, done once
  await thread.locator("[data-jobdar]").nth(7).getByRole("button").click();
  const popup = await openPopupOver(thread, context, extension);
  await expect(popup.getByRole("heading", { level: 1 })).toBeVisible();
  const board = await context.newPage();
  await board.goto(`${extension}/dashboard.html`);
  await expect(board.getByRole("article")).toHaveCount(1);

  // a key that is saved but not switched on changes nothing
  const options = await context.newPage();
  await options.goto(`${extension}/options.html`);
  const form = options.getByRole("form", { name: "IA opcional" });
  await form.getByLabel("API key de Anthropic").fill(KEY);
  await form.getByRole("button", { name: "Guardar ajustes de IA" }).click();
  await expect(form.getByRole("status")).toHaveText(/Ajustes guardados/);
  await thread.reload();
  await expect(thread.locator("[data-jobdar]")).toHaveCount(16);
  await expect(thread.locator("[data-jobdar] .ai")).toHaveCount(0);

  expect(requests).toHaveLength(0);
});

test("one click sends one post, and what comes back is marked", async ({
  context,
  extension,
}) => {
  const requests = await fakeApi(context, () =>
    reply({
      salary: "$95,000 - $120,000 USD per year",
      remote: "On-site",
      location: null,
    }),
  );
  const options = await switchAiOn(context, extension);
  // a page of the extension learns that the AI is on, and never the key
  expect(
    await options.evaluate(() =>
      chrome.runtime.sendMessage({ type: "jobdar/ai" }),
    ),
  ).toEqual({ enabled: true });

  const thread = await context.newPage();
  await thread.goto(HIRING);
  const labels = thread.locator("[data-jobdar]");
  await expect(labels).toHaveCount(16);
  // offered only where the heuristics left something open: 7 of the 16
  await expect(thread.locator("[data-jobdar] .ai")).toHaveCount(7);
  await expect(labels.nth(5).locator(".ai")).toHaveCount(0);
  // showing the button sends nothing
  expect(requests).toHaveLength(0);

  // Tidepool Games: remote, LATAM and EU, no salary
  const tidepool = labels.nth(7);
  await expect(tidepool.locator(".salary")).toBeEmpty();
  await tidepool.getByRole("button", { name: "Completar con IA" }).click();
  await expect(tidepool.locator(".salary")).toHaveText(
    "(IA)$95,000 - $120,000 USD per year",
  );
  await expect(tidepool.locator(".salary small")).toHaveAttribute(
    "title",
    "Completado con IA",
  );
  // the post said remote itself: the model's "On-site" is not used
  await expect(tidepool.locator(".mode")).toHaveText("Remoto");
  await expect(tidepool.locator(".mode small")).toHaveCount(0);
  // asked once: the offer is gone from this label and stays on the others
  await expect(tidepool.locator(".ai")).toHaveCount(0);
  await expect(thread.locator("[data-jobdar] .ai")).toHaveCount(6);

  expect(requests).toHaveLength(1);
  const [request] = requests;
  const headers = request?.headers() ?? {};
  expect(headers["x-api-key"] ?? headers.authorization).toContain(KEY);
  const body = request?.postDataJSON();
  expect(body.messages).toHaveLength(1);
  const sent: string = body.messages[0].content;
  expect(sent.startsWith("Tidepool Games |")).toBe(true);
  // its neighbours in the thread stay where they are
  expect(sent).not.toContain("Northbeam");
  expect(sent).not.toContain("Meridian");
  expect(JSON.stringify(body)).not.toContain(KEY);

  // the popup and the board say where the salary came from
  await tidepool.click();
  const popup = await openPopupOver(thread, context, extension);
  await expect(
    popup.locator("dt", { hasText: "Salario" }).locator("+ dd"),
  ).toHaveText("$95,000 - $120,000 USD per year (USD, al año) (IA)");
  await popup.getByRole("button", { name: "Guardar" }).click();
  const board = await context.newPage();
  await board.goto(`${extension}/dashboard.html`);
  await expect(board.getByRole("article").locator(".salary")).toHaveText(
    "(IA)$95,000 - $120,000 USD per year",
  );
  expect(requests).toHaveLength(1);
});

test("a post saved before asking is saved again with the answer", async ({
  context,
  extension,
}) => {
  await fakeApi(context, () =>
    reply({ ...NOTHING, salary: "€60,000 - €75,000 EUR per year" }),
  );
  await switchAiOn(context, extension);
  const thread = await context.newPage();
  await thread.goto(HIRING);
  // Opalo: hybrid in Belgium, no salary
  const opalo = thread.locator("[data-jobdar]").nth(4);
  await opalo.getByRole("button", { name: "Guardar" }).click();
  await expect(opalo.getByRole("button", { name: "Guardada" })).toBeVisible();

  const board = await context.newPage();
  await board.goto(`${extension}/dashboard.html`);
  await expect(board.getByRole("article").locator(".salary")).toBeEmpty();

  await opalo.getByRole("button", { name: "Completar con IA" }).click();
  // the board is open in another tab and follows the database
  await expect(board.getByRole("article").locator(".salary")).toHaveText(
    "(IA)€60,000 - €75,000 EUR per year",
  );
});

test("a failure says why and can be tried again; nothing found is not asked twice", async ({
  context,
  extension,
}) => {
  let answer: object = {
    status: 401,
    contentType: "application/json",
    body: JSON.stringify({
      type: "error",
      error: { type: "authentication_error", message: "invalid x-api-key" },
    }),
  };
  const requests = await fakeApi(context, () => answer);
  await switchAiOn(context, extension);
  const thread = await context.newPage();
  await thread.goto(HIRING);
  const callwise = thread.locator("[data-jobdar]").nth(10);

  await callwise.getByRole("button", { name: "Completar con IA" }).click();
  const retry = callwise.getByRole("button", {
    name: "La API key no es válida. Reintentar",
  });
  await expect(retry).toBeVisible();
  expect(requests).toHaveLength(1);

  answer = reply(NOTHING);
  await retry.click();
  await expect(callwise.getByText("La IA no encontró más datos")).toBeVisible();
  await expect(callwise.locator(".ai")).toHaveCount(0);
  expect(requests).toHaveLength(2);
});
