import { expect, HIRING, openPopupOver, test } from "./extension";

test("a saved profile puts a score and its reasons on every label", async ({
  context,
  extension,
}) => {
  const thread = await context.newPage();
  await thread.goto(HIRING);
  const labels = thread.locator("[data-jobdar]");
  await expect(labels).toHaveCount(16);
  await expect(thread.locator("[data-jobdar] .score")).toHaveCount(0);
  await expect(thread.locator("[data-jobdar] .reasons")).toHaveCount(0);
  let popup = await openPopupOver(thread, context, extension);
  await expect(
    popup.getByRole("link", { name: /Completa tu perfil/ }),
  ).toBeVisible();
  await popup.close();

  const profile = await context.newPage();
  await profile.goto(`${extension}/options.html`);
  const form = profile.getByRole("form", { name: "Tu perfil" });
  await profile.getByRole("button", { name: "Guardar perfil" }).click();
  await expect(form.getByRole("status")).toBeEmpty();

  await profile
    .getByLabel("Tu stack")
    .fill("ts, react, node, postgres, python, aws, cobol 85");
  await expect(
    profile.getByText(
      "Reconocidas: TypeScript, React, Node.js, PostgreSQL, Python, AWS",
    ),
  ).toBeVisible();
  await expect(profile.getByText(/no se guardan: cobol 85/)).toBeVisible();
  await profile
    .getByLabel("País desde el que trabajas")
    .selectOption("Argentina");
  await profile.getByLabel("Solo me interesa el trabajo remoto").check();
  await profile.getByLabel("Monto").fill("60000");
  await profile.getByLabel("Zona horaria").fill("Buenos Aires");
  await profile.getByRole("button", { name: "Guardar perfil" }).click();
  await expect(form.getByRole("status")).toHaveText(
    /no conoce esa zona horaria/,
  );
  await profile.getByLabel("Zona horaria").fill("America/Lima");
  await profile.getByRole("button", { name: "Guardar perfil" }).click();
  await expect(form.getByRole("status")).toHaveText(/Perfil guardado/);

  await profile.reload();
  await expect(profile.getByLabel("Tu stack")).toHaveValue(
    "TypeScript, React, Node.js, PostgreSQL, Python, AWS",
  );
  await expect(profile.getByLabel("País desde el que trabajas")).toHaveValue(
    "Argentina",
  );
  await expect(
    profile.getByLabel("Solo me interesa el trabajo remoto"),
  ).toBeChecked();
  await expect(profile.getByLabel("Monto")).toHaveValue("60000");
  await expect(profile.getByLabel("Moneda")).toHaveValue("USD");

  await thread.reload();
  const worldwide = labels.nth(0);
  await expect(worldwide.locator(".score")).toHaveText("58");
  await expect(worldwide.locator(".reasons")).toHaveText(
    "1/8 de tu stack, remoto, acepta Argentina, paga cerca de tu mínimo",
  );
  const usOnly = labels.nth(5);
  await expect(usOnly.locator(".score")).toHaveText("20");
  await expect(usOnly.locator(".score")).toHaveAttribute("data-tone", "closed");
  await expect(usOnly.locator(".reasons")).toHaveText(
    "2/3 de tu stack, remoto, no acepta LATAM, paga tu mínimo",
  );
  await expect(usOnly.locator(".reasons [data-tone=closed]")).toHaveText(
    "no acepta LATAM",
  );
  const anywhere = labels.nth(14);
  await expect(anywhere.locator(".score")).toHaveText("82");
  await expect(anywhere.locator(".score")).toHaveAttribute("data-tone", "open");

  await usOnly.click();
  popup = await openPopupOver(thread, context, extension);
  const verdict = popup.getByRole("region", { name: "Compatibilidad" });
  await expect(verdict).toContainText("20de 100");
  await expect(verdict.getByRole("listitem")).toHaveText([
    "2/3 de tu stack",
    "remoto",
    "no acepta LATAM",
    "paga tu mínimo",
  ]);
  await expect(
    popup.getByRole("link", { name: "Editar mi perfil" }),
  ).toHaveAttribute("href", `${extension}/options.html`);

  await usOnly.getByRole("button", { name: "Guardar" }).click();
  await expect(usOnly.getByRole("button", { name: "Guardada" })).toBeVisible();
  const board = await context.newPage();
  await board.goto(`${extension}/dashboard.html`);
  const card = board.getByRole("article");
  await expect(card.locator(".score")).toHaveText("20");
  await expect(card.locator(".reasons")).toHaveText(
    "2/3 de tu stack, remoto, no acepta LATAM, paga tu mínimo",
  );
});

test("a sponsored visa opens an office abroad to someone who would move", async ({
  context,
  extension,
}) => {
  const profile = await context.newPage();
  await profile.goto(`${extension}/options.html`);
  const form = profile.getByRole("form", { name: "Tu perfil" });
  await profile.getByLabel("Tu stack").fill("python, postgres");
  await profile.getByLabel("País desde el que trabajas").selectOption("Peru");
  await profile.getByRole("button", { name: "Guardar perfil" }).click();
  await expect(form.getByRole("status")).toHaveText(/Perfil guardado/);

  const thread = await context.newPage();
  await thread.goto(HIRING);
  const berlin = thread
    .locator("tr.comtr", { hasText: "Loomwork" })
    .locator("[data-jobdar]");
  await expect(berlin.locator(".score")).toHaveAttribute("data-tone", "closed");
  await expect(berlin.locator(".reasons")).toContainText("no acepta LATAM");

  const moves = profile.getByLabel(/Me mudaría/);
  await moves.check();
  await profile.getByRole("button", { name: "Guardar perfil" }).click();
  await expect(form.getByRole("status")).toHaveText(/Perfil guardado/);
  await profile.reload();
  await expect(moves).toBeChecked();

  await thread.reload();
  await expect(berlin.locator(".reasons")).toContainText("patrocina la visa");
  await expect(berlin.locator(".score")).not.toHaveAttribute(
    "data-tone",
    "closed",
  );
});
