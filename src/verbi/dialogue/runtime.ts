// Runs the reducer: executes api/timer/listen effects itself and feeds results back as events.
// Everything else (say, earcon, vibrate, navigate, silence) goes to `onEffect`, which the screens implement.
import type { VerbiApi } from "@/verbi/client";
import type { Recogniser } from "@/verbi/speech";
import { reduce } from "./machine";
import { initialState, type ApiCall, type DialogueEvent, type Effect, type State } from "./types";

export type Dialogue = {
  dispatch(e: DialogueEvent): void;
  getState(): State;
  subscribe(listener: () => void): () => void;
  dispose(): void;
};

export type DialogueOptions = {
  initial?: Partial<State>;
  /** Without one, push-to-talk reports "unsupported" and the dialogue falls back to menu mode. */
  recogniser?: Recogniser;
};

export function createDialogue(api: VerbiApi, onEffect: (e: Effect) => void, opts: DialogueOptions = {}): Dialogue {
  let state = initialState(opts.initial);
  const listeners = new Set<() => void>();
  let timer: ReturnType<typeof setInterval> | undefined;
  let guardian: AbortController | undefined;
  const { recogniser } = opts;

  function dispatch(e: DialogueEvent) {
    const step = reduce(state, e);
    state = step.state;
    if (state.flow.kind !== "guardian") guardian?.abort(); // stop polling once nobody is waiting
    listeners.forEach((l) => l());
    step.effects.forEach(run);
  }

  function run(fx: Effect) {
    if (fx.type === "api") void call(fx);
    if (fx.type === "timer") {
      clearInterval(timer);
      timer = setInterval(() => dispatch({ type: "tick" }), 1000);
    }
    if (fx.type === "timer_stop") clearInterval(timer);
    if (fx.type === "listen" && !fx.on) {
      if (fx.discard) recogniser?.abort();
      else recogniser?.stop();
    }
    if (fx.type === "listen" && fx.on) {
      if (recogniser)
        recogniser.start({
          endOnPause: fx.auto,
          onFinal: (text) => dispatch({ type: "heard", text }),
          onNoSpeech: () => dispatch({ type: "no_speech" }),
          onError: (error) => dispatch({ type: "speech_error", error }),
        });
      else queueMicrotask(() => dispatch({ type: "speech_error", error: "unsupported" }));
    }
    onEffect(fx);
  }

  // Errors and late answers are both safe: the reducer ignores results its current flow is not waiting for.
  async function call(fx: ApiCall) {
    let event: DialogueEvent;
    try {
      event = await result(fx);
    } catch {
      event = { type: "api_error", call: fx.call };
    }
    dispatch(event);
  }

  async function result(fx: ApiCall): Promise<DialogueEvent> {
    switch (fx.call) {
      case "intent":
        return { type: "understood", result: await api.intent(fx.text, { onCall: fx.onCall }, fx.lang) };
      case "summary":
        return { type: "summary", summary: await api.summary() };
      case "transactions":
        return { type: "history", txns: await api.transactions(fx.query), now: Date.now() };
      case "payees":
        return { type: "payees", payees: await api.payees() };
      case "prepare":
        return { type: "prepared", prepared: await api.prepare(fx.body) };
      case "confirm":
        return { type: "confirmed", result: await api.confirm(fx.prepared) };
      case "scam":
        return { type: "scam_verdict", verdict: await api.checkScam(fx.text) };
      case "guardian":
        guardian?.abort();
        guardian = new AbortController();
        return { type: "guardian", intentId: fx.intentId, decision: await api.waitForGuardian(fx.intentId, guardian.signal) };
      case "freeze":
        return { type: "account", frozen: await api.freeze() };
      case "unfreeze":
        return { type: "account", frozen: await api.unfreeze() };
    }
  }

  return {
    dispatch,
    getState: () => state,
    subscribe(listener) {
      listeners.add(listener);
      return () => listeners.delete(listener);
    },
    dispose() {
      clearInterval(timer);
      guardian?.abort();
      recogniser?.abort();
      listeners.clear();
    },
  };
}
