import { expect, settle, signIn, test } from "./helpers";

test("acknowledge, persist, count once and take back", async ({ page, browser }, info) => {
  const slug = info.project.name === "mobile" ? "waiting-for-the-song-to-finish" : "smelling-the-book-first";
  await page.goto(`/index/${slug}`);
  const button = page.getByRole("button", { name: "I do this too." });
  await button.click();
  await expect(page.getByText("You are the first to admit it.")).toBeVisible();
  await page.reload();
  await expect(button).toHaveAttribute("aria-pressed", "true");
  // A second PUT from the same visitor changes nothing.
  const again = await page.evaluate(async () => {
    const id = document.querySelector<HTMLInputElement>('input[name="habit"]')!.value;
    return (await fetch(`/api/habits/${id}/acknowledgement`, { method: "PUT" })).json();
  });
  expect(again).toEqual({ acknowledged: true, count: 1 });
  const other = await browser.newPage();
  await other.goto(page.url());
  await expect(other.getByText("One person does this too.")).toBeVisible();
  await other.close();
  await button.click();
  await expect(page.getByText("Nobody has admitted to this yet.")).toBeVisible();
});

test("submission: validation, moderation, publication", async ({ page }, info) => {
  const title = `Naming the houseplants ${info.project.name}`;
  await page.goto("/submit");
  await page.getByRole("button", { name: "Submit for review" }).click();
  await expect(page.getByText("Give the habit a short title.")).toBeVisible();
  await expect(page.getByLabel("Habit title")).toBeFocused();
  await page.getByLabel("Habit title").fill(title);
  await page.getByLabel("Habit description").fill("See https://example.com for more about this habit of mine.");
  await page.getByLabel("Classification").selectOption("domestic-rituals");
  await page.getByLabel("Submit anonymously").uncheck();
  await page.getByLabel("Name or pseudonym").fill("Fern Owner");
  await page.getByRole("button", { name: "Submit for review" }).click();
  await expect(page.getByText("Links are not accepted here.")).toBeVisible();
  await expect(page.getByLabel("Habit title")).toHaveValue(title);
  await expect(page.getByLabel("Classification")).toHaveValue("domestic-rituals");
  await expect(page.getByLabel("Name or pseudonym")).toHaveValue("Fern Owner");
  await page.getByLabel("Habit description").fill("Every plant has a name and is told about the weather before being watered.");
  await page.getByLabel(/Additional context/).fill("SECRET-CONTEXT for reviewers");
  await settle(page);
  await page.getByRole("button", { name: "Submit for review" }).click();
  await expect(page.getByRole("heading", { name: "Observation received." })).toBeVisible();

  await page.goto(`/index?q=${encodeURIComponent(title)}`);
  await expect(page.getByText("Nothing unusual found here. Yet.")).toBeVisible();

  await signIn(page);
  const record = page.getByRole("listitem").filter({ has: page.locator(`input[value="${title}"]`) });
  await expect(record).toContainText("SECRET-CONTEXT");
  await record.getByLabel("Tags, separated by commas").fill("Plants, plants, Weather!");
  await record.getByRole("button", { name: "Approve and publish" }).click();
  await expect(record).toHaveCount(0);

  await page.goto(`/index?q=${encodeURIComponent(title)}`);
  await page.getByRole("article").getByRole("link", { name: title }).click();
  await expect(page.getByText("Fern Owner")).toBeVisible();
  await expect(page.getByRole("link", { name: "weather" })).toBeVisible();
  expect(await page.content()).not.toContain("SECRET-CONTEXT");
});

test("field note and report go through moderation", async ({ page }, info) => {
  const note = `Mine is a teaspoon with a dent, ${info.project.name}`;
  await page.goto("/index/the-favourite-spoon");
  await settle(page);
  await page.getByLabel("Field note", { exact: true }).fill(note);
  await page.getByRole("button", { name: "Add a field note" }).click();
  await expect(page.getByText("NOTE RECEIVED")).toBeVisible();
  await page.reload();
  await expect(page.getByText(note)).toHaveCount(0);

  await settle(page);
  await page.getByRole("button", { name: "Report this entry" }).click();
  await page.getByRole("dialog").getByLabel("What is wrong?").fill(`Test report ${info.project.name}`);
  await page.getByRole("dialog").getByRole("button", { name: "Send report" }).click();
  await expect(page.getByRole("heading", { name: "Report received." })).toBeVisible();

  await signIn(page);
  await page.goto("/admin?tab=notes");
  const item = page.getByRole("listitem").filter({ hasText: note });
  await item.getByRole("button", { name: "Approve and publish" }).click();
  await expect(item).toHaveCount(0);
  await page.goto("/admin?tab=reports");
  const report = page.getByRole("listitem").filter({ hasText: `Test report ${info.project.name}` });
  await report.getByRole("button", { name: "Dismiss" }).click();
  await expect(report).toHaveCount(0);

  await page.goto("/index/the-favourite-spoon");
  await expect(page.getByText(note)).toBeVisible();
  // Field note text is searchable once approved.
  await page.goto("/index?q=teaspoon");
  await expect(page.getByRole("article").first()).toContainText("The favourite spoon");
});

test("robots and hurried senders are turned away", async ({ page }) => {
  await page.goto("/submit");
  await page.getByLabel("Habit title").fill("Automated habit");
  await page.getByLabel("Habit description").fill("This was written by something in a great hurry.");
  await page.getByLabel("Classification").selectOption("domestic-rituals");
  await page.evaluate(() => { document.querySelector<HTMLInputElement>('input[name="website"]')!.value = "spam"; });
  await page.getByRole("button", { name: "Submit for review" }).click();
  await expect(page.getByRole("heading", { name: "Observation received." })).toBeVisible();
  await signIn(page);
  await expect(page.locator('input[value="Automated habit"]')).toHaveCount(0);
});

test("rate limit stops a flood of notes", async ({ page }) => {
  test.setTimeout(60_000);
  await page.goto("/index/narrating-the-cooking");
  for (let i = 0; i < 8; i++) {
    await settle(page);
    await page.getByLabel("Field note", { exact: true }).fill(`Flood number ${i}`);
    await page.getByRole("button", { name: "Add a field note" }).click();
    await expect(page.getByText("NOTE RECEIVED")).toBeVisible();
    await page.reload();
  }
  await settle(page);
  await page.getByLabel("Field note", { exact: true }).fill("One too many");
  await page.getByRole("button", { name: "Add a field note" }).click();
  await expect(page.getByText(/a lot of observations in one sitting/)).toBeVisible();
});

test("the Familiarity Test records only on request", async ({ page }) => {
  await page.goto("/familiarity");
  for (let i = 0; i < 12; i++) await page.getByRole("button", { name: i < 3 ? "I do this" : "Not me", exact: true }).click();
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("You recognised 3 of 12.");
  const link = page.getByRole("article").first().getByRole("link");
  const href = await link.getAttribute("href");
  await page.getByRole("button", { name: "Record these in the archive" }).click();
  await expect(page.getByText("Recorded. Each entry now counts you.")).toBeVisible();
  await page.goto(href!);
  await expect(page.getByRole("button", { name: "I do this too." })).toHaveAttribute("aria-pressed", "true");
});
