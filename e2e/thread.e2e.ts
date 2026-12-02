import { expect, HIRING, test } from "./extension";

test("the thread bar filters, dismisses and remembers", async ({
  context,
  extension,
}) => {
  const page = await context.newPage();
  await page.goto(HIRING);
  const bar = page.getByRole("region", { name: "Filtro de Jobdar" });
  await expect(bar.getByRole("status")).toHaveText("16 de 16 ofertas");
  await expect(bar.getByLabel("Mostrar")).toBeDisabled();

  await bar.getByLabel("Contiene").fill("clickhouse");
  const rows = page.locator("[data-jobdar]:visible");
  await expect(bar.getByRole("status")).toHaveText("1 de 16 ofertas");
  await expect(rows).toHaveCount(1);
  await expect(page.locator("tr.comtr:visible").first()).toContainText(
    "Plainstats",
  );
  await bar.getByLabel("Contiene").fill("");

  const first = page.locator("tr.comtr", { hasText: "Plainstats" });
  await first.getByRole("button", { name: "Descartar" }).click();
  await expect(first).toBeHidden();
  await expect(bar.getByRole("status")).toHaveText("15 de 16 ofertas");

  await page.reload();
  await expect(bar.getByRole("status")).toHaveText("15 de 16 ofertas");
  await bar.getByLabel("Ver descartadas (1)").check();
  await expect(first).toBeVisible();
  await first.getByRole("button", { name: "Recuperar" }).click();
  await expect(bar.getByLabel("Ver descartadas (0)")).toBeVisible();

  const options = await context.newPage();
  await options.goto(`${extension}/options.html`);
  const profile = options.getByRole("form", { name: "Tu perfil" });
  await profile.getByLabel("Tu stack").fill("TypeScript, React, Python");
  await profile.getByLabel("País desde el que trabajas").selectOption("Peru");
  await profile.getByLabel("Solo me interesa el trabajo remoto").check();
  await profile.getByRole("button", { name: "Guardar perfil" }).click();
  await expect(profile.getByRole("status")).toContainText("Perfil guardado");

  await page.reload();
  await bar.getByLabel("Mostrar").selectOption("Las que aceptan Perú");
  await expect(page.locator("tr.comtr", { hasText: "US only" })).toBeHidden();
  await expect(bar.getByRole("status")).toHaveText("5 de 16 ofertas");
  // remembered
  await page.reload();
  await expect(bar.getByRole("status")).toHaveText("5 de 16 ofertas");
});

test("a job page gets no thread bar", async ({ context }) => {
  const page = await context.newPage();
  await page.goto(
    "https://jobs.lever.co/tunewell/00000000-0000-4000-8000-000000000001",
  );
  await expect(page.locator("[data-jobdar]")).toHaveCount(1);
  await expect(page.locator("[data-jobdar-bar]")).toHaveCount(0);
});
