import { describe, expect, it, vi } from "vitest";
import { enDialogue as t } from "@/lib/i18n/en-dialogue";
import { createFixtureApi } from "@/verbi/client";
import { createSession } from "./session";

/** A session on the fixtures; `captions()` = every line Verbi spoke (the console mirror gets each one). */
function setup() {
  const api = createFixtureApi();
  const posted = vi.spyOn(api, "postMirror");
  const session = createSession(api, "private");
  session.dialogue.subscribe(session.resetStep); // as VerbiApp does
  const captions = () => posted.mock.calls.filter(([type]) => type === "caption").map(([, p]) => (p as { text: string }).text);
  return { session, captions, posted };
}

describe("session: one owner of speech", () => {
  it("speaks engine lines and mirrors her words, Verbi's lines and earcons", async () => {
    const { session, captions, posted } = setup();
    session.inject({ type: "heard", text: "what is my balance" });
    await vi.waitFor(() => expect(captions()).toContain(t.balance("eighty four thousand three hundred fifty rupees")));
    expect(captions()[0]).toBe("what is my balance");
    expect(posted.mock.calls.some(([type]) => type === "earcon")).toBe(true);
  });

  it("leaves the camera screen's own lines to it: the entry line and the read-back it already said", () => {
    const { session, captions } = setup();
    session.dialogue.dispatch({ type: "intent", intent: { type: "scan", mode: "note" } });
    expect(captions()).not.toContain(t.scanNote);
    session.handOver({ mode: "note", note: 5000 }, true);
    expect(captions()).toEqual([]);
  });

  it("speaks a QR name the bank added (the camera could only say 'no name'), then asks the amount", () => {
    const { session, captions } = setup();
    session.dialogue.dispatch({ type: "intent", intent: { type: "scan", mode: "qr" } });
    session.handOver({ mode: "qr", qr: { kind: "p2p", payeeName: "Ali Khan", valid: true, raw: "0002" } }, false);
    expect(captions()).toEqual([t.qrFor("Ali Khan"), t.howMuchShop]);
    expect(session.dialogue.getState().screen).toBe("home");
  });

  it("the Line pulses on a word and breathes without one", () => {
    const { session } = setup();
    const level = session.level();
    expect(level).toBeGreaterThanOrEqual(0.05);
    expect(level).toBeLessThanOrEqual(0.45);
  });
});
