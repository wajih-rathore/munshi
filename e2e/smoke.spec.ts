import { expect, test } from "@playwright/test";

test("root opens the bank home, which links to Verbi", async ({ page }) => {
  await page.goto("/");
  await expect(page).toHaveURL(/\/bank$/);
  await page.getByRole("link", { name: /talk to your bank/i }).click();
  await expect(page.getByRole("main", { name: /hold anywhere to talk/i })).toBeVisible();
});
