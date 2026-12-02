import { readFileSync } from "node:fs";
import { expect, HIRING, test } from "./extension";

test("saves posts, moves them on the board and exports them", async ({
  context,
  extension,
}) => {
  const thread = await context.newPage();
  await thread.goto(HIRING);
  const labels = thread.locator("[data-jobdar] .strip");
  await labels.nth(0).getByRole("button", { name: "Guardar" }).click();
  await expect(
    labels.nth(0).getByRole("button", { name: "Guardada" }),
  ).toBeVisible();

  const board = await context.newPage();
  await board.goto(`${extension}/dashboard.html`);
  const column = (name: string) => board.getByRole("region", { name });
  await expect(column("Guardada").getByRole("article")).toHaveCount(1);
  await expect(
    column("Guardada").getByRole("link", { name: "Plainstats" }),
  ).toHaveAttribute("href", "https://news.ycombinator.com/item?id=90000001");

  await labels.nth(1).getByRole("button", { name: "Guardar" }).click();
  await expect(column("Guardada").getByRole("article")).toHaveCount(2);

  const plainstats = board
    .getByRole("article")
    .filter({ hasText: "Plainstats" });
  await plainstats.locator("[draggable=true]").dragTo(column("Postulé"));
  await expect(column("Postulé").getByRole("article")).toHaveText(/Plainstats/);
  const brokenbox = board.getByRole("article").filter({ hasText: "Brokenbox" });
  await brokenbox.getByLabel("Estado").selectOption({ label: "Entrevista" });
  await expect(column("Entrevista").getByRole("article")).toHaveText(
    /Brokenbox/,
  );
  await expect(column("Guardada").getByRole("article")).toHaveCount(0);

  await plainstats.getByLabel("Notas").fill("Escribir el viernes, =1+1");

  await labels.nth(0).getByRole("button", { name: "Guardada" }).click();

  await board.reload();
  await expect(column("Postulé").getByRole("article")).toHaveText(/Plainstats/);
  await expect(column("Entrevista").getByRole("article")).toHaveText(
    /Brokenbox/,
  );
  await expect(plainstats.getByLabel("Notas")).toHaveValue(
    "Escribir el viernes, =1+1",
  );

  await board.getByLabel("Tecnología").selectOption("Django");
  await expect(board.getByRole("article")).toHaveCount(1);
  await expect(board.getByRole("article")).toHaveText(/Brokenbox/);
  await board.getByLabel("Tecnología").selectOption({ label: "Cualquiera" });
  await board.getByLabel("Buscar").fill("viernes");
  await expect(board.getByRole("article")).toHaveText(/Plainstats/);
  await board.getByLabel("Buscar").fill("");
  await expect(board.getByRole("article")).toHaveCount(2);

  const saved = async (button: string) => {
    const [download] = await Promise.all([
      board.waitForEvent("download"),
      board.getByRole("button", { name: button }).click(),
    ]);
    return {
      name: download.suggestedFilename(),
      text: readFileSync(await download.path(), "utf8"),
    };
  };
  const csv = await saved("Exportar CSV");
  expect(csv.name).toBe("jobdar.csv");
  const lines = csv.text.trimEnd().split("\r\n");
  expect(lines).toHaveLength(3);
  expect(lines[0]).toMatch(/^﻿company,title,status,/);
  expect(lines.find((line) => line.startsWith("Plainstats,"))).toContain(
    'DevOps Engineer,applied,remote,Worldwide,,true,,5000,5000,EUR,month,"€5,000/month"',
  );
  expect(csv.text).toContain('"Escribir el viernes, =1+1"');

  const json = await saved("Exportar JSON");
  expect(json.name).toBe("jobdar.json");
  expect(
    (
      JSON.parse(json.text) as {
        company: string;
        status: string;
        notes?: string;
      }[]
    )
      .map(({ company, status, notes }) => ({ company, status, notes }))
      .sort((a, b) => a.company.localeCompare(b.company)),
  ).toEqual([
    { company: "Brokenbox", status: "interview", notes: undefined },
    {
      company: "Plainstats",
      status: "applied",
      notes: "Escribir el viernes, =1+1",
    },
  ]);

  const broken = board.getByRole("article").filter({ hasText: "Brokenbox" });
  board.once("dialog", (dialog) => dialog.dismiss());
  await broken.getByRole("button", { name: "Quitar Brokenbox" }).click();
  await expect(broken).toHaveCount(1);
  board.once("dialog", (dialog) => dialog.accept());
  await broken.getByRole("button", { name: "Quitar Brokenbox" }).click();
  await expect(broken).toHaveCount(0);

  await thread.reload();
  await expect(labels.getByRole("button", { name: "Guardada" })).toHaveCount(1);
  await expect(labels.getByRole("button", { name: "Guardar" })).toHaveCount(15);
});

test("an empty board says how to fill it", async ({ context, extension }) => {
  const board = await context.newPage();
  await board.goto(`${extension}/dashboard.html`);
  await expect(
    board.getByText("Todavía no hay ofertas guardadas"),
  ).toBeVisible();
});

test("a backup comes back, and a post with no news asks for a follow-up", async ({
  context,
  extension,
}) => {
  const board = await context.newPage();
  await board.goto(`${extension}/dashboard.html`);
  const file = (text: string) => ({
    name: "jobdar.json",
    mimeType: "application/json",
    buffer: Buffer.from(text),
  });
  const input = board.getByLabel("Importar JSON");
  await input.setInputFiles(file("[{}]"));
  await expect(board.getByRole("status")).toHaveText(/no es un respaldo/);

  const ago = (days: number) =>
    new Date(Date.now() - days * 86_400_000).toISOString();
  const job = (id: string, company: string, days: number) => ({
    id,
    url: `https://example.com/${id}`,
    source: "hackernews",
    company,
    stack: [],
    remote: "remote",
    locations: [],
    capturedAt: ago(days),
    status: "applied",
    statusAt: ago(days),
    updatedAt: ago(days),
  });
  await input.setInputFiles(
    file(JSON.stringify([job("a", "Acme", 12), job("b", "Globex", 2)])),
  );
  await expect(board.getByRole("status")).toHaveText("2 ofertas importadas");
  const card = (name: string) =>
    board.getByRole("article").filter({ hasText: name });
  await expect(card("Acme")).toContainText("Sin novedades hace 12 días");
  await expect(card("Globex")).toContainText("Desde hace 2 días");

  await board.getByLabel("Toca dar seguimiento (1)").check();
  await expect(card("Globex")).toHaveCount(0);
  await board.getByLabel("Toca dar seguimiento (1)").uncheck();
  await board.getByLabel("Ordenar").selectOption("Más tiempo sin novedades");
  await expect(board.getByRole("article").first()).toContainText("Acme");
});
