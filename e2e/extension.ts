import { readFileSync } from "node:fs";
import path from "node:path";
import {
  type BrowserContext,
  test as base,
  chromium,
  expect,
  type Page,
} from "@playwright/test";
import type { browser } from "wxt/browser";

const built = path.resolve(".output/chrome-mv3");
const read = (file: string) => readFileSync(`tests/fixtures/${file}`, "utf8");
const thread = read("hackernews/who-is-hiring.html");
const greenhouse = read("greenhouse/job.html");
const lever = read("lever/job.html");
const ashby = read("ashby/job.html");

// csp of the real sites
const CSP = {
  hackernews:
    "default-src 'self'; script-src 'self' 'unsafe-inline' https://www.google.com/recaptcha/ https://www.gstatic.com/recaptcha/ https://cdnjs.cloudflare.com/; frame-src 'self' https://www.google.com/recaptcha/; style-src 'self' 'unsafe-inline'; img-src 'self' https://account.ycombinator.com; frame-ancestors 'self'",
  greenhouse:
    "default-src 'self'; img-src * data: blob:; script-src 'self' 'unsafe-inline' 'unsafe-eval' job-boards.cdn.greenhouse.io; style-src 'self' 'unsafe-inline' https://*.cdn.greenhouse.io; font-src 'self' data:; connect-src 'self'",
  ashby:
    "base-uri 'self'; block-all-mixed-content; connect-src 'self' https://cdn.ashbyprd.com; default-src 'none'; img-src 'self' https://cdn.ashbyprd.com https: data:; script-src 'nonce-i6DO_h27SaoVynQoN9GnyFCaFyZoQNui5Tr2FsAbtZs' https://cdn.ashbyprd.com; style-src 'self' https://cdn.ashbyprd.com https: 'unsafe-inline'; upgrade-insecure-requests; font-src https://cdn.ashbyprd.com https:",
};

export const HIRING = "https://news.ycombinator.com/item?id=50338728";
export const WANTS_TO_BE_HIRED = "https://news.ycombinator.com/item?id=2";
export const GREENHOUSE =
  "https://job-boards.greenhouse.io/harborline/jobs/4000001";
export const GREENHOUSE_REDESIGNED =
  "https://job-boards.greenhouse.io/harborline/jobs/4000003";
export const LEVER =
  "https://jobs.lever.co/tunewell/00000000-0000-4000-8000-000000000001";
export const LEVER_REDESIGNED =
  "https://jobs.lever.co/tunewell/00000000-0000-4000-8000-000000000003";
export const ASHBY =
  "https://jobs.ashbyhq.com/lakebed/00000000-0000-4000-8000-000000000002";

const [ashbyHead = "", ashbyBody = ""] = ashby.split(/<body>|<\/body>/);
export const ASHBY_DRAWN = ashbyBody;

function answer(url: URL): { body: string; csp?: string } | undefined {
  switch (url.hostname) {
    case "news.ycombinator.com":
      if (url.pathname !== "/item") return;
      return {
        csp: CSP.hackernews,
        body:
          url.searchParams.get("id") === "2"
            ? thread.replaceAll("Who is hiring?", "Who wants to be hired?")
            : thread,
      };
    case "job-boards.greenhouse.io":
      return {
        csp: CSP.greenhouse,
        body: GREENHOUSE_REDESIGNED.endsWith(url.pathname)
          ? greenhouse.replaceAll("job__", "j0b__")
          : greenhouse,
      };
    case "jobs.lever.co":
      return {
        body: LEVER_REDESIGNED.endsWith(url.pathname)
          ? lever
              .replaceAll("posting-", "p0sting-")
              .replaceAll("data-qa", "data-x")
          : lever,
      };
    case "acme.example":
      return {
        body: `<script type="application/ld+json">${JSON.stringify({
          "@type": "JobPosting",
          title: "Backend Engineer",
          hiringOrganization: { name: "Acme" },
          jobLocationType: "TELECOMMUTE",
          applicantLocationRequirements: { name: "PE" },
          description: "<p>We use Go.</p>",
        })}</script><h1>Backend Engineer</h1>`,
      };
    case "jobs.ashbyhq.com":
      return {
        csp: CSP.ashby,
        body: `${ashbyHead}<body><div id="root"></div></body></html>`,
      };
  }
}

export const test = base.extend<{
  context: BrowserContext;
  extension: string;
}>({
  // biome-ignore lint/correctness/noEmptyPattern: playwright needs it
  context: async ({}, use) => {
    const context = await chromium.launchPersistentContext("", {
      // the default shell has no extensions
      channel: "chromium",
      args: [
        `--disable-extensions-except=${built}`,
        `--load-extension=${built}`,
      ],
    });
    // nothing leaves the machine
    await context.route("**/*", (route) => {
      const url = new URL(route.request().url());
      if (url.protocol === "chrome-extension:") return route.continue();
      const page = answer(url);
      if (!page) return route.abort();
      return route.fulfill({
        contentType: "text/html; charset=utf-8",
        headers: page.csp ? { "content-security-policy": page.csp } : {},
        body: page.body,
      });
    });
    // a fresh install opens the profile
    const isWelcome = (page: Page) => page.url().endsWith("/options.html");
    let welcome: Page | undefined;
    await expect
      .poll(() => {
        welcome = context.pages().find(isWelcome);
        return Boolean(welcome);
      })
      .toBe(true);
    await welcome?.close();
    await use(context);
    await context.close();
  },

  extension: async ({ context }, use) => {
    const worker =
      context.serviceWorkers()[0] ??
      (await context.waitForEvent("serviceworker"));
    // node gives null for this scheme
    await use(`chrome-extension://${new URL(worker.url()).host}`);
  },
});

declare const chrome: typeof browser;

// the real popup is out of reach: fake the active tab
export async function openPopupOver(
  thread: Page,
  context: BrowserContext,
  extension: string,
) {
  await thread.bringToFront();
  const worker = context.serviceWorkers()[0];
  if (!worker) throw new Error("the extension's service worker is not running");
  const tabId = await worker.evaluate(async () => {
    const [tab] = await chrome.tabs.query({
      active: true,
      currentWindow: true,
    });
    return tab?.id;
  });
  const popup = await context.newPage();
  await popup.addInitScript((id) => {
    // @ts-expect-error only the id is read
    chrome.tabs.query = async () => [{ id }];
  }, tabId);
  await popup.goto(`${extension}/popup.html`);
  return popup;
}

export { expect } from "@playwright/test";
