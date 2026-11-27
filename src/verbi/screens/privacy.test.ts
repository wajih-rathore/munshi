// The privacy invariant (docs/DESIGN.md §7.10): outside Open mode, no payee name or amount reaches the DOM,
// the document title or the arrival line. Rendered to markup for every demo view, in English and in Urdu.
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { LANG_KEY, type Lang } from "@/lib/i18n/lang";
import { arrival } from "./arrival";
import { DEMO, DEMO_PEOPLE, type DemoEntry } from "./demo";
import { VerbiScreen } from "./VerbiScreen";

const render = ({ view, ctx }: DemoEntry) => renderToStaticMarkup(createElement(VerbiScreen, { view, ctx, onAction: () => {} }));

function secrets({ view }: DemoEntry): string[] {
  const out: string[] = [];
  if ("payee" in view && view.payee) out.push(view.payee.name);
  if ("said" in view) out.push(view.said.name);
  if ("amount" in view) out.push(String(view.amount), view.amount.toLocaleString("en-PK"));
  return out;
}

describe.each<Lang>(["en", "ur"])("Verbi screens keep names and amounts off screen (%s)", (lang) => {
  beforeEach(() => vi.stubGlobal("localStorage", { getItem: (key: string) => (key === LANG_KEY ? lang : null) }));
  afterEach(() => vi.unstubAllGlobals());

  const hidden = DEMO.filter((d) => d.ctx.privacy !== "open" && secrets(d).length);

  it("covers the screens that carry names and amounts", () => {
    expect(hidden.map((d) => d.view.screen)).toEqual(expect.arrayContaining(["confirm", "amount"]));
  });

  it.each(hidden.map((d) => [d.id, d] as const))("%s", (_, d) => {
    const html = render(d);
    const { title, say } = arrival(d.view, d.ctx);
    for (const s of secrets(d)) {
      expect(html).not.toContain(s);
      expect(`${title} ${say}`).not.toContain(s);
    }
  });

  it("no image or link address carries a person's name, in any mode", () => {
    const words = Object.values(DEMO_PEOPLE).flatMap((p) => p.name.toLowerCase().split(/\s+/));
    for (const d of DEMO) {
      for (const [, url] of render(d).matchAll(/\b(?:src|href)="([^"]*)"/g)) {
        for (const w of words) expect(url.toLowerCase(), `${d.id}: ${url}`).not.toContain(w);
      }
    }
  });

  it("Open mode does show the amount (so the check above can fail)", () => {
    const open = DEMO.find((d) => d.id === "b3-ready-open")!;
    expect(render(open)).toContain("5,000");
  });

  it("renders in the chosen language", () => {
    const urdu = /[\u0600-\u06FF]/.test(render(DEMO.find((d) => d.id === "b3-ready-open")!));
    expect(urdu).toBe(lang === "ur");
  });
});
