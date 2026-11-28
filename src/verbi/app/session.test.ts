import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { enDialogue as t } from "@/lib/i18n/en-dialogue";
import { EAR } from "@/verbi/audio/ear/detector";
import { playClips } from "@/verbi/audio/ear/playback";
import { createFixtureApi } from "@/verbi/client";
import { createSession } from "./session";

// Ear mode plays clips through Web Audio, which node lacks: a fake player that finishes when told to.
let finish: (played: boolean) => void = () => {};
vi.mock("@/verbi/audio/ear/playback", () => ({
  playClips: vi.fn(() => {
    const done = new Promise<boolean>((r) => (finish = r));
    return { done, stop: vi.fn(() => finish(false)) };
  }),
}));
vi.mock("@/verbi/audio/ear/calibration", () => ({ savedEarSide: () => "left" }));
vi.mock("@/verbi/audio/earcons", async (real) => ({ ...(await real<object>()), audioOut: () => ({ ac: {}, master: {} }) }));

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
    session.handOver({ mode: "qr", qr: { kind: "p2p", payeeName: "Ali Aan", valid: true, raw: "0002" } }, false);
    expect(captions()).toEqual([t.qrFor("Ali Aan"), t.howMuchShop]);
    expect(session.dialogue.getState().screen).toBe("home");
  });

  it("opens the mic after a question has been spoken (Verbi speaking itself)", async () => {
    const { session, posted } = setup();
    session.inject({ type: "heard", text: "send five thousand to Zainab" });
    await vi.waitFor(() => expect(session.dialogue.getState().flow.kind).toBe("ask_payee"));
    // No recogniser in node: the mic request fails at once, but the listen-start sound proves it was opened.
    await vi.waitFor(() => expect(posted.mock.calls.some(([type, p]) => type === "earcon" && (p as { name: string }).name === "listenStart")).toBe(true));
  });

  it("keeps the mic shut after a question in screen-reader mode", async () => {
    vi.stubGlobal("localStorage", { getItem: () => "off" });
    try {
      const { session } = setup();
      session.inject({ type: "heard", text: "send five thousand to Zainab" });
      await vi.waitFor(() => expect(session.dialogue.getState().flow.kind).toBe("ask_payee"));
      await vi.waitFor(() => expect(session.dialogue.getState().phase).toBe("idle"));
    } finally {
      vi.unstubAllGlobals();
    }
  });

  it("the Line pulses on a word and breathes without one", () => {
    const { session } = setup();
    const level = session.level();
    expect(level).toBeGreaterThanOrEqual(0.05);
    expect(level).toBeLessThanOrEqual(0.45);
  });
});

describe("session: screen-reader mode", () => {
  const speak = vi.fn();
  beforeEach(() => {
    vi.stubGlobal("localStorage", { getItem: (k: string) => (k === "verbi.selfVoicing" ? "off" : null), setItem: () => {} });
    vi.stubGlobal("window", { speechSynthesis: { speak, cancel: () => {}, getVoices: () => [] } });
  });
  afterEach(() => vi.unstubAllGlobals());

  it("sends Munshi's answers to the polite live region, never to its own voice, and moves on", async () => {
    const { session, captions } = setup();
    session.inject({ type: "heard", text: "what is my balance" });
    const line = t.balance("eighty four thousand three hundred fifty rupees");
    await vi.waitFor(() => expect(session.heard()).toMatchObject({ text: line, urgent: false }));
    expect(captions()).toContain(line); // the console still gets it
    expect(speak).not.toHaveBeenCalled();
    await vi.waitFor(() => expect(session.dialogue.getState().phase).toBe("idle"));
  });

  it("sends the scam pause to the assertive region, and a repeated line is still a change", async () => {
    const { session } = setup();
    session.dialogue.dispatch({ type: "set_on_call", onCall: true });
    session.inject({ type: "heard", text: "send fifty thousand to Bilal Ahmed" });
    await vi.waitFor(() => expect(session.heard().urgent).toBe(true));
    expect(session.dialogue.getState().screen).toBe("guard_pause");
    const first = session.heard().text;
    session.dialogue.dispatch({ type: "intent", intent: { type: "repeat" } });
    await vi.waitFor(() => expect(session.heard().n).toBeGreaterThan(1));
    expect(session.heard().text.trim()).toBe(first.trim());
    expect(session.heard().text).not.toBe(first);
    expect(speak).not.toHaveBeenCalled();
  });
});

describe("session: ear mode", () => {
  it("asks for the ear aloud, plays the line only while at the ear, and shows the console no value", async () => {
    const api = createFixtureApi();
    const posted = vi.spyOn(api, "postMirror");
    const session = createSession(api, "private", true);
    const captions = () => posted.mock.calls.filter(([type]) => type === "caption").map(([, p]) => (p as { text: string }).text);

    session.inject({ type: "heard", text: "what is my balance" });
    await vi.waitFor(() => expect(session.earState()).toBe("waiting"));
    expect(captions()).toEqual(["what is my balance", t.spokenAtEar, t.holdToEar]);
    expect(playClips).not.toHaveBeenCalled();

    session.setAtEar(true);
    expect(session.earState()).toBe("playing");
    expect(playClips).toHaveBeenLastCalledWith({}, ["your-balance-is", "84", "thousand", "3", "hundred", "50", "rupees"], "left", EAR.volume);

    session.setAtEar(false); // lowered: stops, and waits for the ear again
    await vi.waitFor(() => expect(session.earState()).toBe("waiting"));

    session.setAtEar(true); // raised again: starts over, and this time plays to the end
    expect(playClips).toHaveBeenCalledTimes(2);
    finish(true);
    await vi.waitFor(() => expect(session.earState()).toBe("off"));
    expect(session.dialogue.getState().phase).toBe("idle");
    expect(captions().join(" ")).not.toMatch(/eighty/);
  });
});
