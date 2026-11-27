// Every Munshi screen state on /dev/screens, in both languages, read from the accessibility tree (what TalkBack gets):
// every interactive element has a name, and each screen has exactly one h1 (#30).
import { expect, test } from "@playwright/test";

const INTERACTIVE = "button|link|checkbox|radio|switch|textbox|searchbox|combobox|slider|spinbutton|tab|menuitem|option";
const unnamed = new RegExp(`^\\s*- (${INTERACTIVE})(?: \\[[^\\]]*\\])*:?$`); // `- button` with no "name"
const h1 = /^\s*- heading "[^"]+" \[level=1\]/;

for (const lang of ["en", "ur"] as const) {
  test(`every screen names its controls and has one h1 (${lang})`, async ({ page }) => {
    await page.addInitScript((l) => localStorage.setItem("verbi.lang", l), lang);
    await page.goto("/dev/screens");
    const screens = page.locator("li > div[id]");
    await expect(screens.first()).toBeAttached();
    const problems: string[] = [];
    for (const screen of await screens.all()) {
      const id = await screen.getAttribute("id");
      const tree = (await screen.ariaSnapshot()).split("\n");
      const headings = tree.filter((l) => h1.test(l)).length;
      if (headings !== 1) problems.push(`${id}: ${headings} h1`);
      for (const line of tree.filter((l) => unnamed.test(l))) problems.push(`${id}: unnamed ${line.trim()}`);
    }
    expect(await screens.count()).toBeGreaterThan(30);
    expect(problems).toEqual([]);
  });
}
