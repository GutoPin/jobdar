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

  // a post saved in another tab shows up without reloading the board
  await labels.nth(1).getByRole("button", { name: "Guardar" }).click();
  await expect(column("Guardada").getByRole("article")).toHaveCount(2);

  // with the mouse
  const plainstats = board
    .getByRole("article")
    .filter({ hasText: "Plainstats" });
  await plainstats.locator("[draggable=true]").dragTo(column("Postulé"));
  await expect(column("Postulé").getByRole("article")).toHaveText(/Plainstats/);
  // with the keyboard
  const brokenbox = board.getByRole("article").filter({ hasText: "Brokenbox" });
  await brokenbox.getByLabel("Estado").selectOption({ label: "Entrevista" });
  await expect(column("Entrevista").getByRole("article")).toHaveText(
    /Brokenbox/,
  );
  await expect(column("Guardada").getByRole("article")).toHaveCount(0);

  await plainstats.getByLabel("Notas").fill("Escribir el viernes, =1+1");

  // saving the same post again must not undo any of this
  await labels.nth(0).getByRole("button", { name: "Guardada" }).click();

  await board.reload();
  await expect(column("Postulé").getByRole("article")).toHaveText(/Plainstats/);
  await expect(column("Entrevista").getByRole("article")).toHaveText(
    /Brokenbox/,
  );
  await expect(plainstats.getByLabel("Notas")).toHaveValue(
    "Escribir el viernes, =1+1",
  );

  // filters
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

  // removing asks first, because the notes go with the post
  const broken = board.getByRole("article").filter({ hasText: "Brokenbox" });
  board.once("dialog", (dialog) => dialog.dismiss());
  await broken.getByRole("button", { name: "Quitar Brokenbox" }).click();
  await expect(broken).toHaveCount(1);
  board.once("dialog", (dialog) => dialog.accept());
  await broken.getByRole("button", { name: "Quitar Brokenbox" }).click();
  await expect(broken).toHaveCount(0);

  // the thread remembers what is saved after a reload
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
