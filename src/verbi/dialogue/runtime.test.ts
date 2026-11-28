import { describe, expect, it, vi } from "vitest";
import { enDialogue as t } from "@/lib/i18n/en-dialogue";
import { amountInWords as words } from "@/lib/money";
import { createFixtureApi } from "@/verbi/client";
import { createDialogue } from "./runtime";
import type { Effect } from "./types";

const setup = (opts = {}) => {
  const effects: Effect[] = [];
  const d = createDialogue(createFixtureApi(), (fx) => effects.push(fx), { initial: { privacy: "private" }, ...opts });
  const said = () => effects.flatMap((x) => (x.type === "say" ? [x.text] : []));
  return { d, effects, said };
};

describe("runtime", () => {
  it("runs api effects and feeds the answers back", async () => {
    const { d, said } = setup();
    d.dispatch({ type: "heard", text: "what is my balance" });
    await vi.waitFor(() => expect(said()).toEqual([t.balance(words(84350))]));
    expect(d.getState().phase).toBe("speaking");
  });

  it("drives a full payment against the fixtures", async () => {
    const { d, said } = setup();
    d.dispatch({ type: "heard", text: "send 5000 to ali khan" });
    await vi.waitFor(() => expect(d.getState().flow.kind).toBe("confirm"));
    d.dispatch({ type: "hold_complete" });
    await vi.waitFor(() => expect(d.getState().flow).toMatchObject({ kind: "done", outcome: "paid" }));
    expect(said()).toContain(t.paid(words(5000), "Ali Khan"));
  });

  it("ticks the cancel window into the confirm step", async () => {
    vi.useFakeTimers();
    const { d, said } = setup();
    d.dispatch({ type: "heard", text: "send 25000 to ali khan" }); // medium risk in the fixtures
    await vi.waitFor(() => expect(d.getState().flow.kind).toBe("cancel_window"));
    await vi.advanceTimersByTimeAsync(10_000);
    expect(d.getState().flow.kind).toBe("confirm");
    expect(said().at(-1)).toBe(t.holdToPay);
    vi.useRealTimers();
  });

  it("Cancel while the auto-opened mic is open aborts it instead of stopping", () => {
    const rec = { start: vi.fn(), stop: vi.fn(), abort: vi.fn() };
    const { d, said } = setup({ recogniser: rec });
    d.dispatch({ type: "talk_start" });
    d.dispatch({ type: "intent", intent: { type: "cancel" } });
    expect(rec.abort).toHaveBeenCalledOnce();
    expect(rec.stop).not.toHaveBeenCalled();
    expect(said()).not.toContain(t.noSpeech);
  });

  it("without a recogniser, push-to-talk falls back to the menu", async () => {
    const { d, effects } = setup();
    d.dispatch({ type: "talk_start" });
    await vi.waitFor(() => expect(effects).toContainEqual({ type: "navigate", screen: "menu" }));
  });
});
