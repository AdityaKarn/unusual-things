import { expect, isMobile, status, test } from "./helpers";

test("homepage shows real entries and random discovery works", async ({ page }) => {
  await page.goto("/");
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("You are probably not the only person who does that.");
  await expect(page.getByRole("region", { name: "Recently documented" }).getByRole("article")).toHaveCount(6);
  await expect(page.getByRole("region", { name: "Classifications" }).getByRole("listitem")).toHaveCount(10);
  const random = page.getByRole("region", { name: "I wonder if anyone else does this." });
  await random.getByRole("button", { name: /Show me something unusual/ }).click();
  const title = random.locator("article h2").last();
  await expect(title).toBeVisible();
  const first = await title.textContent();
  await random.getByRole("button", { name: "Another one" }).click();
  await expect(title).not.toHaveText(first!);
  const second = await title.textContent();
  await random.getByRole("link", { name: "Read entry" }).click();
  await expect(page.getByRole("heading", { level: 1 })).toHaveText(second!);
  await expect(page).toHaveURL(/\/index\/[a-z0-9-]+$/);
});

test("search, clear and no results", async ({ page }) => {
  await page.goto("/index");
  await expect(page.getByRole("article")).toHaveCount(24);
  const box = page.getByLabel("Search the index");
  await box.fill("spoon");
  await expect(status(page)).toHaveText("1 entry, closest match");
  await expect(page.getByRole("article")).toHaveCount(1);
  await expect(page.getByRole("article")).toContainText("The favourite spoon");
  await expect(page).toHaveURL("/index?q=spoon");
  await box.fill("xylophone");
  await expect(page.getByText("Nothing unusual found here. Yet.")).toBeVisible();
  await page.getByRole("button", { name: "Clear search" }).click();
  await expect(page.getByRole("article")).toHaveCount(24);
  await expect(page).toHaveURL("/index");
  await box.fill("digital");
  await expect(status(page)).toHaveText(/^4 entries/);
});

test("filters combine, survive the view switch, Back and a reload, and clear", async ({ page }) => {
  await page.goto("/index");
  const open = async () => { if (isMobile(page)) await page.getByRole("button", { name: /^Filter/ }).click(); };
  const close = async () => { if (isMobile(page)) await page.getByRole("button", { name: /^Show \d+ entr/ }).click(); };
  await open();
  const scope = isMobile(page) ? page.getByRole("dialog") : page.locator("main");
  await scope.getByRole("button", { name: /^Domestic rituals/ }).click();
  await scope.getByRole("button", { name: /^Digital peculiarities/ }).click();
  await expect(page).toHaveURL(/class=domestic-rituals,digital-peculiarities|class=domestic-rituals%2Cdigital-peculiarities/);
  await scope.getByRole("button", { name: /^phone/ }).click();
  await expect(scope.getByRole("button", { name: /^phone/ })).toHaveAttribute("aria-pressed", "true");
  await close();
  await expect(status(page)).toHaveText(/^3 entries/);
  await page.getByRole("button", { name: "cards" }).click();
  await expect(page).toHaveURL(/view=cards/);
  await expect(status(page)).toHaveText(/^3 entries/);
  await expect(page.getByRole("article")).toHaveCount(3);
  await page.getByRole("article").first().getByRole("link").click();
  await expect(page.getByText("DO YOU DO THIS TOO?")).toBeVisible();
  await page.goBack();
  await expect(status(page)).toHaveText(/^3 entries/);
  await expect(page.getByRole("button", { name: "cards" })).toHaveAttribute("aria-pressed", "true");
  await page.reload();
  await expect(page.getByRole("article")).toHaveCount(3);
  await page.getByRole("button", { name: "Clear all" }).click();
  await expect(status(page)).toHaveText(/^4\d entries/);
  await expect(page.getByRole("button", { name: "cards" })).toHaveAttribute("aria-pressed", "true");
});

test("sorting and load more", async ({ page }) => {
  await page.goto("/index");
  const order = page.getByLabel("Order");
  await order.selectOption("oldest");
  await expect(page.getByRole("article").first()).toContainText("UH-0001");
  await page.getByRole("button", { name: /^Show \d+ more/ }).click();
  await expect.poll(() => page.getByRole("article").count()).toBeGreaterThanOrEqual(40);
  const numbers = await page.getByRole("article").locator("p >> nth=0").allTextContents();
  expect(new Set(numbers).size).toBe(numbers.length);
  await order.selectOption("random");
  await expect(page).toHaveURL(/sort=random&seed=/);
  await expect(status(page)).toContainText("random order");
});

test("classification pages search within themselves", async ({ page }) => {
  await page.goto("/classifications");
  await page.getByRole("link", { name: "Time-related behaviours" }).click();
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Time-related behaviours");
  await expect(page.getByRole("article")).toHaveCount(4);
  await page.getByLabel("Search the index").fill("song");
  await expect(page.getByRole("article")).toHaveCount(1);
  await expect(page).toHaveURL("/classifications/time-related-behaviours?q=song");
});

test("random page, observatory and unknown pages", async ({ page }) => {
  await page.goto("/random");
  const title = page.locator("article h2").last();
  const first = await title.textContent();
  await page.getByRole("button", { name: "Another one" }).click();
  await expect(title).not.toHaveText(first!);
  await page.goto("/observatory");
  await expect(page.getByText("Entries on record")).toBeVisible();
  expect((await page.goto("/index/no-such-habit"))!.status()).toBe(404);
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Nothing unusual found here. Yet.");
});

test("a failed request offers a retry", async ({ page }) => {
  await page.goto("/index");
  await page.route("**/api/habits?*", (r) => r.fulfill({ status: 503, body: "{}" }));
  await page.getByLabel("Search the index").fill("door");
  await expect(page.getByText("The drawer is stuck.")).toBeVisible();
  await page.unroute("**/api/habits?*");
  await page.getByRole("button", { name: "Try again" }).click();
  await expect(page.getByRole("article").first()).toBeVisible();
});

test("navigation works on this screen size and nothing overflows", async ({ page }) => {
  await page.goto("/");
  if (isMobile(page)) {
    await page.getByRole("button", { name: "Menu" }).click();
    await page.getByRole("navigation", { name: "Mobile" }).getByRole("link", { name: "About" }).click();
    await expect(page.getByRole("dialog")).toBeHidden();
  } else await page.getByRole("navigation", { name: "Main" }).getByRole("link", { name: "About" }).click();
  await expect(page).toHaveURL("/about");
  for (const path of ["/", "/index", "/index?view=cards", "/index/the-favourite-spoon", "/classifications", "/submit", "/about", "/observatory", "/familiarity", "/random"]) {
    await page.goto(path);
    expect(await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth), path).toBeLessThanOrEqual(0);
    await expect(page.getByRole("heading", { level: 1 })).toHaveCount(1);
  }
});

test("active filters can be taken off one at a time", async ({ page }) => {
  await page.goto("/index?class=domestic-rituals,object-attachment&tags=kitchen&view=cards");
  await expect(status(page)).toHaveText(/^3 entries/);
  await page.getByRole("button", { name: "Remove filter: Domestic rituals" }).click();
  await expect(status(page)).toHaveText(/^1 entry/);
  await page.getByLabel("Order").selectOption("oldest");
  await page.getByRole("button", { name: "list" }).click();
  await expect(page).toHaveURL(/class=object-attachment&tags=kitchen&sort=oldest$/);
  await page.getByRole("button", { name: "Remove filter: kitchen" }).click();
  await expect(status(page)).toHaveText(/^4 entries/);
});

test("a chosen card can be pulled from the homepage drawer", async ({ page }) => {
  await page.goto("/");
  const random = page.getByRole("region", { name: "I wonder if anyone else does this." });
  const edge = random.getByRole("list", { name: "Cards in the drawer" }).getByRole("button").last();
  const number = (await edge.textContent())!.slice(0, 7);
  await edge.click();
  await expect(random.getByRole("article").last()).toContainText(number);
  await expect(random.getByRole("button", { name: "Another one" })).toBeFocused();
});

test("widening the window closes the mobile menu", async ({ page }) => {
  test.skip(!isMobile(page), "Small screens only.");
  await page.goto("/");
  await page.getByRole("button", { name: "Menu" }).click();
  await expect(page.getByRole("dialog")).toBeVisible();
  await page.setViewportSize({ width: 1200, height: 800 });
  await page.getByRole("navigation", { name: "Main" }).getByRole("link", { name: "Classifications" }).click();
  await expect(page).toHaveURL("/classifications");
});
