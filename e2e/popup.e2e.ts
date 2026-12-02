import type { Page } from "@playwright/test";
import { expect, HIRING, openPopupOver, test } from "./extension";

const row = (popup: Page, name: string) =>
  popup.locator("dt", { hasText: name }).locator("+ dd");

test("the popup shows the selected post and saves it", async ({
  context,
  extension,
}) => {
  const thread = await context.newPage();
  await thread.goto(HIRING);

  let popup = await openPopupOver(thread, context, extension);
  await expect(popup.getByRole("heading", { level: 1 })).toHaveText(
    "Plainstats",
  );
  await popup.close();

  await thread.locator("[data-jobdar]").nth(12).click();
  await expect(thread.locator("[data-jobdar][data-selected]")).toHaveCount(1);
  popup = await openPopupOver(thread, context, extension);
  await expect(popup.getByRole("heading", { level: 1 })).toHaveText(
    "Gatecheck",
  );
  await expect(
    popup.getByText("Founding Staff / Principal Engineer"),
  ).toBeVisible();
  await expect(row(popup, "Modalidad")).toHaveText("Remoto");
  await expect(row(popup, "Ubicación")).toHaveText("Todo el mundo");
  await expect(row(popup, "Zona horaria")).toHaveText("Berlin timezone");
  await expect(row(popup, "Acepta LATAM")).toHaveText("Sí");
  await expect(row(popup, "Salario")).toHaveText("€120k-€200k (EUR, al año)");
  await expect(row(popup, "Patrocinio de visa")).toHaveText("No");
  await expect(row(popup, "Stack")).toHaveText(
    "Terraform, Rust, Go, PostgreSQL, React, TypeScript, AWS, GCP",
  );
  await expect(
    popup.getByRole("link", { name: "Abrir el tablero" }),
  ).toHaveAttribute("href", `${extension}/dashboard.html`);

  await popup.getByRole("button", { name: "Guardar" }).click();
  await expect(popup.getByRole("button", { name: "Guardada" })).toBeVisible();
  await popup.close();

  await thread
    .locator("[data-jobdar]")
    .nth(1)
    .getByRole("button", { name: "Guardar" })
    .focus();
  popup = await openPopupOver(thread, context, extension);
  await expect(popup.getByRole("heading", { level: 1 })).toHaveText(
    "Brokenbox",
  );
  await expect(popup.getByRole("button", { name: "Guardar" })).toBeVisible();
  await popup.close();

  const board = await context.newPage();
  await board.goto(`${extension}/dashboard.html`);
  await expect(board.getByRole("article")).toHaveText(/Gatecheck/);
  await thread.reload();
  await expect(
    thread
      .locator("[data-jobdar]")
      .nth(12)
      .getByRole("button", { name: "Guardada" }),
  ).toHaveText("Guardada");
});

test("the popup says what to open on a page it does not read", async ({
  context,
  extension,
}) => {
  const popup = await context.newPage();
  await popup.goto(`${extension}/popup.html`);
  await expect(
    popup.getByText("Esta página no parece una oferta"),
  ).toBeVisible();
  await expect(popup.getByRole("button")).toHaveCount(0);
});

test("the popup reads and saves a job on any site", async ({
  context,
  extension,
}) => {
  const page = await context.newPage();
  await page.goto("https://acme.example/jobs?id=7&utm_source=x");
  await expect(page.locator("[data-jobdar]")).toHaveCount(0);

  // a test cannot click the toolbar icon, which is what grants the tab
  const source = { url: page.url(), html: await page.content() };
  const popup = await context.newPage();
  await popup.addInitScript((result) => {
    // @ts-expect-error only the id is read
    chrome.tabs.query = async () => [{ id: 1 }];
    // @ts-expect-error only the result is read
    chrome.scripting.executeScript = async () => [{ result }];
  }, source);
  await popup.goto(`${extension}/popup.html`);
  await expect(popup.getByRole("heading", { level: 1 })).toHaveText("Acme");
  await expect(row(popup, "Ubicación")).toHaveText("Perú");
  await popup.getByRole("button", { name: "Guardar" }).click();
  await expect(popup.getByRole("button", { name: "Guardada" })).toBeVisible();

  const board = await context.newPage();
  await board.goto(`${extension}/dashboard.html`);
  await expect(board.getByRole("link", { name: "Acme" })).toHaveAttribute(
    "href",
    "https://acme.example/jobs?id=7",
  );
});
