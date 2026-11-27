"use client";
// Dev-only utterance injection (docs/07 "Dev and testing hooks"): type what you would say, as if spoken.
// Screens mount <DevInjector/>; it renders only with ?dev=1 in the URL. Used by E2E and the emulator.
import { useEffect, useState, useSyncExternalStore } from "react";
import type { DialogueEvent } from "./types";

type Props = { dispatch: (e: DialogueEvent) => void; onCall: boolean };

export function UtteranceBox({ dispatch, onCall }: Props) {
  const [text, setText] = useState("");
  return (
    <form
      className="flex h-full items-center gap-2"
      onSubmit={(e) => {
        e.preventDefault();
        if (text.trim()) dispatch({ type: "heard", text: text.trim() });
        setText("");
      }}
    >
      <input
        aria-label="Utterance"
        className="min-w-0 flex-1 rounded border border-neutral-400 bg-white px-2 py-1 text-black"
        value={text}
        onChange={(e) => setText(e.target.value)}
        placeholder="send 5000 to Ali"
      />
      <button type="submit" className="rounded bg-neutral-200 px-3 py-1 text-black">
        Say
      </button>
      <label className="flex items-center gap-1">
        <input type="checkbox" checked={onCall} onChange={(e) => dispatch({ type: "set_on_call", onCall: e.target.checked })} />
        On a call
      </label>
    </form>
  );
}

const noSubscribe = () => () => {};
const isDev = () => new URLSearchParams(window.location.search).get("dev") === "1";

const BAR = "3.25rem";

/** Fixed to the bottom of the screen; renders nothing unless the URL has ?dev=1. It sets --dev-bar so the Verbi
 *  screens shrink by its height instead of sitting underneath it. */
export function DevInjector(props: Props) {
  const dev = useSyncExternalStore(noSubscribe, isDev, () => false);
  useEffect(() => {
    if (!dev) return;
    document.documentElement.style.setProperty("--dev-bar", BAR);
    return () => {
      document.documentElement.style.removeProperty("--dev-bar");
    };
  }, [dev]);
  if (!dev) return null;
  return (
    <div style={{ height: BAR, background: "#262626" }} className="fixed inset-x-0 bottom-0 z-50 px-2 text-sm text-white">
      <UtteranceBox {...props} />
    </div>
  );
}
