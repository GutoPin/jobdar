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

  // nothing picked yet: the first post on screen
  let popup = await openPopupOver(thread, context, extension);
  await expect(popup.getByRole("heading", { level: 1 })).toHaveText(
    "Plainstats",
  );
  await popup.close();

  // a click on a label picks its post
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

  // so does tabbing into a label: the button is its only stop
  await thread.locator("[data-jobdar]").nth(1).getByRole("button").focus();
  popup = await openPopupOver(thread, context, extension);
  await expect(popup.getByRole("heading", { level: 1 })).toHaveText(
    "Brokenbox",
  );
  await expect(popup.getByRole("button", { name: "Guardar" })).toBeVisible();
  await popup.close();

  // what the popup saved is on the board and marked in the thread
  const board = await context.newPage();
  await board.goto(`${extension}/dashboard.html`);
  await expect(board.getByRole("article")).toHaveText(/Gatecheck/);
  await thread.reload();
  await expect(
    thread.locator("[data-jobdar]").nth(12).getByRole("button"),
  ).toHaveText("Guardada");
});

test("the popup says what to open on a page it does not read", async ({
  context,
  extension,
}) => {
  // opened as a tab with nothing replaced: the active tab is the popup itself
  const popup = await context.newPage();
  await popup.goto(`${extension}/popup.html`);
  await expect(
    popup.getByText("Abre una oferta en Greenhouse, Lever o Ashby"),
  ).toBeVisible();
  await expect(popup.getByRole("button")).toHaveCount(0);
});
