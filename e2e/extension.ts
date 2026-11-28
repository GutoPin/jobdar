import { readFileSync } from "node:fs";
import path from "node:path";
import { type BrowserContext, test as base, chromium } from "@playwright/test";

const built = path.resolve(".output/chrome-mv3");
const thread = readFileSync(
  "tests/fixtures/hackernews/who-is-hiring.html",
  "utf8",
);
// the header the real site sends, so the label is tested under the same rules
const csp =
  "default-src 'self'; script-src 'self' 'unsafe-inline' https://www.google.com/recaptcha/ https://www.gstatic.com/recaptcha/ https://cdnjs.cloudflare.com/; frame-src 'self' https://www.google.com/recaptcha/; style-src 'self' 'unsafe-inline'; img-src 'self' https://account.ycombinator.com; frame-ancestors 'self'";

export const HIRING = "https://news.ycombinator.com/item?id=50338728";
export const WANTS_TO_BE_HIRED = "https://news.ycombinator.com/item?id=2";

/** A browser with the built extension loaded, and Hacker News served from disk. */
export const test = base.extend<{
  context: BrowserContext;
  /** origin of the extension's own pages, "chrome-extension://<id>" */
  extension: string;
}>({
  // biome-ignore lint/correctness/noEmptyPattern: playwright reads the fixture names from this pattern
  context: async ({}, use) => {
    const context = await chromium.launchPersistentContext("", {
      // the bundled chromium runs extensions headless; the default shell does not
      channel: "chromium",
      args: [
        `--disable-extensions-except=${built}`,
        `--load-extension=${built}`,
      ],
    });
    // no request leaves the machine: anything not answered here is refused
    await context.route("**/*", (route) => {
      const url = new URL(route.request().url());
      if (url.protocol === "chrome-extension:") return route.continue();
      if (url.hostname !== "news.ycombinator.com" || url.pathname !== "/item") {
        return route.abort();
      }
      const body =
        url.searchParams.get("id") === "2"
          ? thread.replaceAll("Who is hiring?", "Who wants to be hired?")
          : thread;
      return route.fulfill({
        contentType: "text/html; charset=utf-8",
        headers: { "content-security-policy": csp },
        body,
      });
    });
    await use(context);
    await context.close();
  },

  extension: async ({ context }, use) => {
    const worker =
      context.serviceWorkers()[0] ??
      (await context.waitForEvent("serviceworker"));
    // not URL.origin: Node gives "null" for a scheme it does not know
    await use(`chrome-extension://${new URL(worker.url()).host}`);
  },
});

export { expect } from "@playwright/test";
