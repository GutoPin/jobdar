import { expect, HIRING, openPopupOver, test } from "./extension";

test.use({ locale: "en-US" });

test("a browser that is not in Spanish gets English", async ({
  context,
  extension,
}) => {
  const profile = await context.newPage();
  await profile.goto(`${extension}/options.html`);
  await expect(profile).toHaveTitle("Jobdar: your profile");
  await expect(profile.locator("html")).toHaveAttribute("lang", "en");
  await profile.getByLabel("Your stack").fill("ts, react");
  await profile.getByLabel("Country you work from").selectOption("Argentina");
  await profile.getByRole("button", { name: "Save profile" }).click();
  await expect(profile.getByText(/Profile saved/)).toBeVisible();

  const thread = await context.newPage();
  await thread.goto(HIRING);
  const first = thread.locator("[data-jobdar]").first();
  await expect(first).toContainText("accepts Argentina");
  await expect(first.locator("div[lang]").first()).toHaveAttribute(
    "lang",
    "en",
  );
  await expect(
    thread.getByRole("region", { name: "Jobdar filter" }),
  ).toContainText("16 of 16 posts");
  await first.getByRole("button", { name: "Save" }).click();
  await expect(first.getByRole("button", { name: "Saved" })).toBeVisible();

  const popup = await openPopupOver(thread, context, extension);
  await expect(
    popup.getByRole("link", { name: "Open the board" }),
  ).toBeVisible();

  const board = await context.newPage();
  await board.goto(`${extension}/dashboard.html`);
  await expect(board).toHaveTitle("Jobdar: saved jobs");
  await expect(board.getByRole("article")).toContainText("Plainstats");
});
