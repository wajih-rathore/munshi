import { expect, test } from "@playwright/test";

test("root opens the bank's sign-in; /verbi opens Verbi", async ({ page }) => {
  await page.goto("/");
  await expect(page).toHaveURL(/\/bank$/);
  await expect(page.getByRole("button", { name: /sign in with passkey/i })).toBeVisible();
  await page.goto("/verbi");
  await expect(page.getByRole("main")).toBeVisible(); // onboarding on a new phone, then the talk surface
});

test("Munshi is installable: Chrome finds no problem with the manifest, icons or service worker", async ({ page, context }) => {
  await page.goto("/guardian");
  expect(await page.evaluate(() => navigator.serviceWorker.ready.then((r) => r.active?.scriptURL))).toMatch(/\/sw\.js$/);
  const { installabilityErrors } = await (await context.newCDPSession(page)).send("Page.getInstallabilityErrors");
  expect(installabilityErrors.filter((e) => e.errorId !== "in-incognito")).toEqual([]); // test contexts are incognito
});
