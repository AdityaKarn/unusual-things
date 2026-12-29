import { expect, type Page, test as base } from "@playwright/test";

/** Every test fails on an uncaught page error. Each test also gets its own address for rate limiting. */
export const test = base.extend<{ guard: void }>({
  guard: [async ({ page, context }, use, info) => {
    const n = info.workerIndex * 1000 + Math.floor(Math.random() * 999);
    await context.setExtraHTTPHeaders({ "x-real-ip": `10.${info.project.name === "mobile" ? 1 : 0}.${n % 250}.${Math.floor(Math.random() * 250)}` });
    const errors: string[] = [];
    page.on("pageerror", (e) => errors.push(`${page.url()} ${e.message}`));
    page.on("console", (m) => { if (m.type() === "error" && /hydrat|Minified React/i.test(m.text())) errors.push(m.text()); });
    await use();
    expect(errors).toEqual([]);
  }, { auto: true }],
});
export { expect };

export const isMobile = (page: Page) => page.viewportSize()!.width < 768;
export const status = (page: Page) => page.locator("main").getByRole("status").filter({ hasText: /entr(y|ies)/ }).first();

export async function signIn(page: Page) {
  await page.goto("/admin");
  await page.getByLabel("Password").fill("test-password");
  await page.getByRole("button", { name: "Sign in" }).click();
  await expect(page.getByRole("heading", { name: "Administration" })).toBeVisible();
}
/** Forms refuse to be sent within two seconds of loading. */
export const settle = (page: Page) => page.waitForTimeout(2100);
