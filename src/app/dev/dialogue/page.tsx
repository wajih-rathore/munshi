"use client";
// Dev harness for the dialogue engine: inject utterances, simulate camera results and guardian decisions,
// and watch the effects. Plain on purpose; the real screens come from the UI kit.
import { useEffect, useMemo, useState, useSyncExternalStore } from "react";
import { createDialogue, type DialogueEvent, type Effect, type PrivacyMode } from "@/verbi/dialogue";
import { UtteranceBox } from "@/verbi/dialogue/dev";
import { createApi, createFixtureApi } from "@/verbi/client";
import { pickRecogniser } from "@/verbi/speech";

const describe = (fx: Effect) => {
  const { type, ...rest } = fx;
  return `${type} ${JSON.stringify(rest)}`;
};

const CAMERA: Record<string, DialogueEvent> = {
  "Bill: LESCO": {
    type: "camera_result",
    result: { mode: "bill", bill: { biller: "LESCO", consumerNumber: "0412345678901", month: "October", amountDue: 3450, dueDate: "15 November" } },
  },
  "Note: 5000": { type: "camera_result", result: { mode: "note", note: 5000 } },
  "QR: Al-Madina, 1200": {
    type: "camera_result",
    result: { mode: "qr", qr: { kind: "merchant", payeeName: "Al-Madina Store", city: "Lahore", amount: 1200, valid: true, raw: "000201-demo" } },
  },
  "QR: no amount": {
    type: "camera_result",
    result: { mode: "qr", qr: { kind: "p2p", payeeName: "Ali Khan", valid: true, raw: "000201-p2p" } },
  },
  "QR: damaged": { type: "camera_result", result: { mode: "qr", qr: { kind: "merchant", valid: false, raw: "garbage" } } },
};

export default function DialogueHarness() {
  const [server, setServer] = useState(false);
  const [log, setLog] = useState<string[]>([]);
  const [amount, setAmount] = useState("5000");

  const dialogue = useMemo(() => {
    const api = server ? createApi() : createFixtureApi();
    const d = createDialogue(
      api,
      (fx) => {
        setLog((l) => [describe(fx), ...l].slice(0, 200));
        if (fx.type === "say") setTimeout(() => d.dispatch({ type: "spoken" })); // no TTS here: "speaking" ends at once
      },
      { initial: { privacy: "private" }, recogniser: pickRecogniser(api.stt) ?? undefined },
    );
    return d;
  }, [server]);
  useEffect(() => () => dialogue.dispose(), [dialogue]);

  const state = useSyncExternalStore(dialogue.subscribe, dialogue.getState, dialogue.getState);
  const { dispatch } = dialogue;
  const f = state.flow;
  const pendingId = "prepared" in f && f.prepared ? f.prepared.paymentIntent.id : "";

  const button = (label: string, e: DialogueEvent, disabled = false) => (
    <button key={label} disabled={disabled} onClick={() => dispatch(e)} className="rounded bg-neutral-200 px-2 py-1 text-black disabled:opacity-40">
      {label}
    </button>
  );

  return (
    <main className="mx-auto flex max-w-3xl flex-col gap-4 p-4 text-sm">
      <h1 className="text-lg font-semibold">Dialogue harness</h1>

      <section className="flex flex-wrap items-center gap-3">
        <label className="flex items-center gap-1">
          <input type="checkbox" checked={server} onChange={(e) => setServer(e.target.checked)} /> Use server API (otherwise fixtures)
        </label>
        <label className="flex items-center gap-1">
          Privacy
          <select
            value={state.privacy ?? ""}
            onChange={(e) => dispatch({ type: "set_privacy", privacy: e.target.value as PrivacyMode })}
            className="rounded border px-1 text-black"
          >
            <option value="" disabled>
              not chosen
            </option>
            <option value="private">private</option>
            <option value="quiet">quiet</option>
            <option value="open">open</option>
          </select>
        </label>
        <button
          onPointerDown={() => dispatch({ type: "talk_start" })}
          onPointerUp={() => dispatch({ type: "talk_end" })}
          className="rounded bg-emerald-200 px-3 py-1 text-black"
        >
          Hold to talk (mic)
        </button>
      </section>

      <UtteranceBox dispatch={dispatch} onCall={state.onCall} />

      <section className="flex flex-wrap gap-2">
        {button("Repeat", { type: "intent", intent: { type: "repeat" } })}
        {button("Cancel", { type: "intent", intent: { type: "cancel" } })}
        {button("Help", { type: "intent", intent: { type: "help" } })}
        {button("Dismiss screen", { type: "dismiss" })}
        {button("Hold complete (thumbprint)", { type: "hold_complete" }, f.kind !== "confirm")}
      </section>

      <section className="flex flex-wrap gap-2">
        <span className="self-center">Camera:</span>
        {Object.entries(CAMERA).map(([label, e]) => button(label, e, f.kind !== "camera"))}
      </section>

      <section className="flex flex-wrap gap-2">
        <span className="self-center">Guardian:</span>
        {button("Allow", { type: "guardian", intentId: pendingId, decision: "allow" }, f.kind !== "guardian")}
        {button("Block", { type: "guardian", intentId: pendingId, decision: "block" }, f.kind !== "guardian")}
      </section>

      <section className="flex flex-wrap items-center gap-2">
        <span>Pickers:</span>
        {f.kind === "ask_payee" && f.pool.map((p) => button(p.nickname, { type: "choose_payee", payeeId: p.id }))}
        <input aria-label="Amount" value={amount} onChange={(e) => setAmount(e.target.value)} className="w-24 rounded border px-1 text-black" />
        {button("Choose amount", { type: "choose_amount", amount: Number(amount) }, f.kind !== "ask_amount")}
      </section>

      <pre className="overflow-auto rounded bg-neutral-100 p-2 text-black">
        {JSON.stringify(
          { phase: state.phase, screen: state.screen, flow: f.kind, misses: state.misses, onCall: state.onCall, frozen: state.frozen },
          null,
          1,
        )}
      </pre>

      <ol className="flex flex-col gap-1 font-mono text-xs">
        {log.map((line, i) => (
          <li key={log.length - i} className={line.startsWith("say") ? "font-semibold" : "text-neutral-500"}>
            {line}
          </li>
        ))}
      </ol>
    </main>
  );
}
