// Every Munshi screen state on /dev/screens fits its 390x844 phone frame without scrolling, in both languages:
// Nastaliq needs more room than Atkinson, and Cancel must never be pushed off the bottom (#59).
import { expect, test } from "@playwright/test";

for (const lang of ["en", "ur"] as const) {
  test(`no screen scrolls in its 390x844 frame (${lang})`, async ({ page }) => {
    await page.addInitScript((l) => localStorage.setItem("verbi.lang", l), lang);
    await page.goto("/dev/screens");
    const surfaces = page.locator("li > div[id] > [data-surface]");
    await expect(surfaces.first()).toBeAttached();
    if (lang === "ur") await page.waitForFunction(() => [...document.fonts].some((f) => f.family.includes("Nastaliq") && f.status === "loaded"));
    await page.evaluate(() => document.fonts.ready);
    expect(await surfaces.count()).toBeGreaterThan(30);
    const scrolling = await surfaces.evaluateAll((els) =>
      els.filter((e) => e.scrollHeight > e.clientHeight).map((e) => `${e.parentElement?.id}: ${e.scrollHeight} > ${e.clientHeight}`),
    );
    expect(scrolling).toEqual([]);
  });
}
