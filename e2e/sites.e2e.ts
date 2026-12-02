import { readFileSync } from "node:fs";
import { ADAPTERS } from "../src/adapters";
import {
  ASHBY,
  ASHBY_DRAWN,
  expect,
  GREENHOUSE,
  GREENHOUSE_REDESIGNED,
  LEVER,
  LEVER_REDESIGNED,
  test,
} from "./extension";

/** The label as the first thing inside the first block of the description. */
const INSIDE_DESCRIPTION =
  ".job__description > div:first-child > [data-jobdar]:first-child";

test("the extension asks for the supported sites and nothing else", () => {
  for (const browser of ["chrome", "firefox"]) {
    const manifest = JSON.parse(
      readFileSync(`.output/${browser}-mv3/manifest.json`, "utf8"),
    );
    const hosts = manifest.content_scripts.flatMap(
      (script: { matches: string[] }) =>
        script.matches.map((pattern) => new URL(pattern.replace("*", "")).host),
    );
    expect(hosts.sort()).toEqual(ADAPTERS.map(({ host }) => host).sort());
    expect(manifest.permissions).toBeUndefined();
    expect(manifest.host_permissions).toBeUndefined();
    expect(manifest.optional_host_permissions).toBeUndefined();
    // the toolbar, the extensions page and the stores each want a size
    expect(Object.keys(manifest.icons)).toEqual([
      "16",
      "32",
      "48",
      "96",
      "128",
    ]);
  }
});

test("Firefox is told that data leaves only if the user switches the AI on", () => {
  const settings = (browser: string) =>
    JSON.parse(readFileSync(`.output/${browser}-mv3/manifest.json`, "utf8"))
      .browser_specific_settings;
  expect(settings("chrome")).toBeUndefined();
  expect(settings("firefox").gecko).toMatchObject({
    id: "jobdar@gutopin",
    data_collection_permissions: {
      required: ["none"],
      optional: ["websiteContent", "authenticationInfo"],
    },
  });
});

test("labels a Greenhouse job and saves it under its clean address", async ({
  context,
  extension,
}) => {
  const page = await context.newPage();
  // the way people arrive: with a tracking tail on the address
  await page.goto(`${GREENHOUSE}?gh_src=newsletter#app`);

  const label = page.locator("[data-jobdar] .strip");
  await expect(label).toHaveCount(1);
  await expect(label.locator(".mode")).toHaveText("Remoto");
  await expect(label.locator(".where")).toHaveText("Solo Canadá, EE. UU.");
  await expect(label.locator(".salary")).toHaveText("$115,200 - $162,000 USD");
  await expect(label.locator(".stack")).toHaveText(
    "Rust, ClickHouse, NATS, Rails, Ruby, Kafka+3",
  );
  // at the top of the description, not above the application form
  await expect(page.locator(INSIDE_DESCRIPTION)).toHaveCount(1);

  await label.getByRole("button", { name: "Guardar" }).click();
  await expect(label.getByRole("button", { name: "Guardada" })).toBeVisible();
  const board = await context.newPage();
  await board.goto(`${extension}/dashboard.html`);
  await expect(board.getByRole("link", { name: "Harborline" })).toHaveAttribute(
    "href",
    GREENHOUSE,
  );
});

test("puts the label back when the site redraws the post", async ({
  context,
}) => {
  const page = await context.newPage();
  await page.goto(GREENHOUSE);
  const label = page.locator("[data-jobdar] .strip");
  await expect(label).toHaveCount(1);
  await label.getByRole("button", { name: "Guardar" }).click();
  await expect(label.getByRole("button", { name: "Guardada" })).toBeVisible();

  // left alone, the label stays put: nothing takes it out and puts it back,
  // not even the second look the extension takes three seconds in
  await page.evaluate(() => {
    const moves = { count: 0 };
    Object.assign(window, { moves });
    new MutationObserver((records) => {
      for (const record of records) {
        for (const node of [...record.addedNodes, ...record.removedNodes]) {
          if (node instanceof HTMLElement && node.dataset.jobdar) moves.count++;
        }
      }
    }).observe(document, { childList: true, subtree: true });
  });
  await page.waitForTimeout(3500);
  expect(await page.evaluate("window.moves.count")).toBe(0);

  // what a framework does when it draws a part of the page again
  await page.evaluate(() => {
    const description = document.querySelector(".job__description");
    document.querySelector("[data-jobdar]")?.remove();
    description?.replaceWith(description.cloneNode(true));
  });
  // at once: it is the change to the page that brings it back, not a timer
  await expect(page.locator(INSIDE_DESCRIPTION)).toHaveCount(1, {
    timeout: 1500,
  });
  await expect(page.locator("[data-jobdar]")).toHaveCount(1);
  // the same label, not a new one that forgot it was saved
  await expect(label.getByRole("button", { name: "Guardada" })).toBeVisible();
});

test("finds the post again when the site replaces the whole page", async ({
  context,
}) => {
  const page = await context.newPage();
  await page.goto(GREENHOUSE);
  await expect(page.locator("[data-jobdar]")).toHaveCount(1);

  // what Greenhouse's React does when it gives up on the page the server
  // sent: it throws away <html> itself and draws a new one
  await page.evaluate(() => {
    const fresh = document.documentElement.cloneNode(true) as HTMLElement;
    fresh.querySelector("[data-jobdar]")?.remove();
    document.replaceChild(fresh, document.documentElement);
  });
  await expect(page.locator(INSIDE_DESCRIPTION)).toHaveCount(1, {
    timeout: 1500,
  });
});

test("labels a Lever job, and not its application form", async ({
  context,
}) => {
  const page = await context.newPage();
  await page.goto(LEVER);
  const label = page.locator("[data-jobdar] .strip");
  await expect(label).toHaveCount(1);
  await expect(label.locator(".mode")).toHaveText("Remoto");
  await expect(label.locator(".salary")).toHaveText(
    "132,948.00–189,927.00 USD",
  );
  await expect(label.locator(".stack")).toHaveText(
    "Java, ClickHouse, BigQuery, Snowflake, Kubernetes, Terraform+2",
  );
  // the whole amount shows: a salary cut short reads as another number
  expect(
    await label
      .locator(".salary")
      .evaluate((salary) => salary.scrollWidth <= salary.clientWidth),
  ).toBe(true);

  await page.goto(`${LEVER}/apply`);
  await expect(page.locator(".posting-headline")).toBeVisible();
  await expect(page.locator("[data-jobdar]")).toHaveCount(0);
});

test("still labels a job when the site changed its markup", async ({
  context,
}) => {
  const page = await context.newPage();
  await page.goto(LEVER_REDESIGNED);
  const label = page.locator("[data-jobdar] .strip");
  await expect(label).toHaveCount(1);
  // read from what the page tells search engines: less, but nothing wrong
  await expect(label.locator(".salary")).toHaveText(
    "132,948.00–189,927.00 USD",
  );
  await expect(label.locator(".stack")).toContainText("Java, ClickHouse");
});

test("gives a site that draws itself time before reading it the generic way", async ({
  context,
}) => {
  const page = await context.newPage();
  await page.goto(GREENHOUSE_REDESIGNED);
  await expect(page.locator("h1")).toBeVisible();
  // an adapter that finds nothing may just be early
  await page.waitForTimeout(1000);
  await expect(page.locator("[data-jobdar]")).toHaveCount(0);
  // three seconds in, the page is what it is
  const label = page.locator("[data-jobdar] .strip");
  await expect(label).toHaveCount(1);
  await expect(label.locator(".salary")).toHaveText("$115,200 - $162,000 USD");
});

test("labels an Ashby job once the page has drawn it, and follows it", async ({
  context,
}) => {
  const page = await context.newPage();
  await page.goto(ASHBY);
  // the page arrives empty; nothing to label yet, and no guessing meanwhile
  await expect(page.locator("#root")).toBeEmpty();
  await expect(page.locator("[data-jobdar]")).toHaveCount(0);

  const draw = (html: string) =>
    page.evaluate((drawn) => {
      const root = document.querySelector("#root");
      if (root) root.innerHTML = drawn;
    }, html);
  await draw(ASHBY_DRAWN);

  const label = page.locator("[data-jobdar] .strip");
  await expect(label).toHaveCount(1, { timeout: 1500 });
  await expect(label.locator(".mode")).toHaveText("Remoto");
  await expect(label.locator(".where")).toHaveText("Todo el mundo");
  await expect(label.locator(".stack")).toHaveText("PostgreSQL, Python, GCP");
  const first = await page.locator("[data-jobdar]").getAttribute("data-jobdar");

  // back to the list of jobs without loading a page: the label goes
  await page.evaluate(() => history.pushState({}, "", "/lakebed"));
  await draw("<h1>Open roles at Lakebed</h1>");
  await expect(page.locator("[data-jobdar]")).toHaveCount(0);

  // on to another job, again without loading a page: a label of its own
  await page.evaluate(() =>
    history.pushState({}, "", "/lakebed/00000000-0000-4000-8000-000000000009"),
  );
  await draw(ASHBY_DRAWN.replace("AI Platform Engineer", "Support Engineer"));
  await expect(label).toHaveCount(1);
  expect(
    await page.locator("[data-jobdar]").getAttribute("data-jobdar"),
  ).not.toBe(first);
});
