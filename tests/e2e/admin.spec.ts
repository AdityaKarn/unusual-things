import { expect, signIn, test } from "./helpers";

test("administration is closed to visitors", async ({ page, context }) => {
  await page.goto("/admin?tab=statistics");
  await expect(page.getByRole("heading", { name: "Archive staff only" })).toBeVisible();
  await page.getByLabel("Password").fill("wrong");
  await page.getByRole("button", { name: "Sign in" }).click();
  await expect(page.getByText(/were not recognised/)).toBeVisible();
  await context.addCookies([{ name: "index_local_admin", value: `${Date.now() + 1e9}.${"0".repeat(64)}`, url: "http://localhost:3111" }]);
  await page.goto("/admin");
  await expect(page.getByRole("heading", { name: "Archive staff only" })).toBeVisible();
});

test("classifications, tags, featuring and withdrawal", async ({ page }, info) => {
  test.skip(info.project.name === "mobile", "Changes shared records, so it runs once.");
  await signIn(page);
  await page.goto("/admin?tab=categories");
  const add = page.locator("main").getByRole("listitem").last();
  await add.getByLabel("Code").fill("zz");
  await add.getByLabel("Name").fill("Test drawer");
  await add.getByRole("button", { name: "Add classification" }).click();
  const added = page.locator("main").getByRole("listitem").filter({ has: page.locator('input[value="Test drawer"]') });
  await expect(added).toHaveCount(1);
  await page.goto("/classifications/test-drawer");
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Test drawer");
  await page.goto("/admin?tab=categories");
  await added.getByRole("button", { name: "Delete" }).click();
  await added.getByRole("button", { name: "Delete" }).click();
  await expect(added).toHaveCount(0);

  await page.goto("/admin?tab=tags");
  const tag = page.locator("main").getByRole("listitem").filter({ has: page.getByLabel("Rename loyalty") });
  await tag.getByLabel("Rename loyalty").fill("devotion");
  await tag.getByRole("button", { name: "Rename" }).click();
  await expect(page.getByLabel("Rename devotion")).toBeVisible();
  await page.goto("/index?q=devotion");
  await expect(page.getByRole("article")).toContainText("The favourite spoon");

  await page.goto("/admin?tab=habits&status=approved&q=second+goodbye");
  await page.getByRole("button", { name: "Feature on homepage" }).click();
  await expect(page.getByRole("button", { name: "Stop featuring" })).toBeVisible();
  await page.goto("/");
  await expect(page.getByRole("region", { name: "Featured observation" })).toContainText("The second goodbye");

  await page.goto("/admin?tab=habits&status=approved&q=second+goodbye");
  await page.getByRole("button", { name: "Withdraw" }).click();
  await page.getByRole("button", { name: "Withdraw this entry" }).click();
  await expect(page.getByText("Nothing here. All is in order.")).toBeVisible();
  expect((await page.goto("/index/the-second-goodbye"))!.status()).toBe(404);
  await page.goto("/admin?tab=habits&status=rejected&q=second+goodbye");
  const before = await page.getByText(/^UH-\d+$/).textContent();
  await page.getByRole("button", { name: "Approve and publish" }).click();
  await page.goto("/index/the-second-goodbye");
  await expect(page.locator("article > div > p").getByText(before!)).toBeVisible();
  await page.goto("/admin?tab=statistics");
  await expect(page.getByRole("heading", { name: "Entries", exact: true })).toBeVisible();
  await page.getByRole("button", { name: "Sign out" }).click();
  await expect(page.getByRole("heading", { name: "Archive staff only" })).toBeVisible();
});
