import { expect, HIRING, test, WANTS_TO_BE_HIRED } from "./extension";

test("labels every job post of a Who is hiring thread", async ({ context }) => {
  const page = await context.newPage();
  await page.goto(HIRING);

  // the saved page has 15 job posts, 2 replies, a dead comment and a "."
  const labels = page.locator("[data-jobdar] .strip");
  await expect(labels).toHaveCount(15);

  // each label sits inside the comment it describes
  const first = page.locator("tr.comtr", { hasText: "Plainstats" }).first();
  await expect(first.locator(".strip .mode")).toHaveText("Remoto");
  await expect(first.locator(".strip .where")).toHaveText("Worldwide");
  await expect(first.locator(".strip .salary")).toHaveText("€5,000/month");
  await expect(first.locator(".strip .stack")).toHaveText(
    "Elasticsearch, ClickHouse, Ansible, OpenTofu, Docker, Grafana+2",
  );

  const usOnly = labels.nth(5);
  await expect(usOnly.locator(".where")).toHaveText("Solo US");
  await expect(usOnly.locator(".where")).toHaveAttribute("data-tone", "closed");
  await expect(usOnly.locator(".salary")).toHaveText("$180k–$200k");

  const hybrid = labels.nth(11);
  await expect(hybrid.locator(".mode")).toHaveText("Híbrido");
  await expect(hybrid.locator(".where")).toHaveText("Switzerland");
  await expect(hybrid.locator(".salary")).toHaveText("From CHF 9,236/month");

  // replies and the "." comment get none
  await expect(
    page.locator("tr.comtr", { hasText: "open to contractors" }).first(),
  ).toBeVisible();
  for (const row of await page
    .locator("tr.comtr", { hasText: "open to contractors" })
    .all()) {
    await expect(row.locator("[data-jobdar]")).toHaveCount(0);
  }
});

test("the page's own style does not reach the label", async ({ context }) => {
  const page = await context.newPage();
  await page.goto(HIRING);
  await page.addStyleTag({
    content:
      "span, div { color: rgb(255, 0, 0) !important; font-size: 40px !important; }",
  });
  const mode = page.locator("[data-jobdar] .strip .mode").first();
  await expect(mode).toHaveCSS("color", "rgb(20, 48, 74)");
  await expect(mode).toHaveCSS("font-size", "11px");
});

test("leaves a Who wants to be hired thread alone", async ({ context }) => {
  const page = await context.newPage();
  await page.goto(WANTS_TO_BE_HIRED);
  await expect(page.locator("tr.comtr").first()).toBeVisible();
  await expect(page.locator("[data-jobdar]")).toHaveCount(0);
});
