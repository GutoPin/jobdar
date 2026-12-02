import { expect, HIRING, openPopupOver, test } from "./extension";

test("a saved profile puts a score and its reasons on every label", async ({
  context,
  extension,
}) => {
  const thread = await context.newPage();
  await thread.goto(HIRING);
  const labels = thread.locator("[data-jobdar]");
  await expect(labels).toHaveCount(16);
  // no profile, no score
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
  // nothing can be saved without a country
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
  await profile.getByRole("button", { name: "Guardar perfil" }).click();
  await expect(form.getByRole("status")).toHaveText(/Perfil guardado/);

  // it is still there after closing the page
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
  // the same scores the unit tests reach by hand for these posts
  const worldwide = labels.nth(0);
  await expect(worldwide.locator(".score")).toHaveText("58");
  await expect(worldwide.locator(".reasons")).toHaveText(
    "1/8 de tu stack · remoto · acepta Argentina · salario en otra moneda o sin tope",
  );
  const usOnly = labels.nth(5);
  await expect(usOnly.locator(".score")).toHaveText("20");
  await expect(usOnly.locator(".score")).toHaveAttribute("data-tone", "closed");
  await expect(usOnly.locator(".reasons")).toHaveText(
    "2/3 de tu stack · remoto · no acepta LATAM · paga tu mínimo",
  );
  await expect(usOnly.locator(".reasons [data-tone=closed]")).toHaveText(
    "no acepta LATAM",
  );
  const anywhere = labels.nth(14);
  await expect(anywhere.locator(".score")).toHaveText("80");
  await expect(anywhere.locator(".score")).toHaveAttribute("data-tone", "open");

  // the popup spells the same thing out
  await usOnly.click();
  popup = await openPopupOver(thread, context, extension);
  await expect(
    popup.locator("dt", { hasText: "Compatibilidad" }).locator("+ dd"),
  ).toHaveText(
    "20 de 100 · 2/3 de tu stack · remoto · no acepta LATAM · paga tu mínimo",
  );
  await expect(
    popup.getByRole("link", { name: "Editar mi perfil" }),
  ).toHaveAttribute("href", `${extension}/options.html`);

  // and the board says the same as the label
  await usOnly.getByRole("button", { name: "Guardar" }).click();
  await expect(usOnly.getByRole("button", { name: "Guardada" })).toBeVisible();
  const board = await context.newPage();
  await board.goto(`${extension}/dashboard.html`);
  const card = board.getByRole("article");
  await expect(card.locator(".score")).toHaveText("20");
  await expect(card.locator(".reasons")).toHaveText(
    "2/3 de tu stack · remoto · no acepta LATAM · paga tu mínimo",
  );
});
