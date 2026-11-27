"use client";
// Dev-only review page: every Verbi screen in every state, each in a 390×844 phone frame. Labels are inline (not user-facing).
import { useState, useSyncExternalStore } from "react";
import { currentLang } from "@/lib/i18n/lang";
import { langProps } from "@/lib/i18n/live";
import { urReason } from "@/lib/i18n/ur-core-lib";
import { Surface } from "@/ui";
import { saveLang, subscribePrefs } from "@/verbi/app/prefs";
import { VerbiScreen } from "@/verbi/screens/VerbiScreen";
import { DEMO } from "@/verbi/screens/demo";
import type { VerbiAction, VerbiView } from "@/verbi/screens/view";

// As app/view.ts does: the server's English reasons are shown in Urdu.
const inUrdu = (v: VerbiView): VerbiView =>
  v.screen === "guard" || (v.screen === "scam" && v.state === "verdict")
    ? { ...v, reasons: v.reasons.map(urReason) }
    : v.screen === "confirm" && v.state === "failed"
      ? { ...v, reason: urReason(v.reason) }
      : v;

export function Screens() {
  const [last, setLast] = useState<{ id: string; action: VerbiAction } | null>(null);
  const lang = useSyncExternalStore(subscribePrefs, currentLang, () => null); // null on the server: localStorage decides
  return (
    <Surface kind="console" className="flex min-h-dvh flex-col gap-8 p-8">
      <header className="flex flex-col gap-2">
        <h1 className="text-stage-title">Verbi screens</h1>
        <p className="text-stage-body text-fg-2">
          {DEMO.length} states. Last action: <output className="font-mono">{last ? `${last.id} → ${JSON.stringify(last.action)}` : "none"}</output>
        </p>
        {lang && (
          <button type="button" onClick={() => saveLang(lang === "ur" ? "en" : "ur")} className="self-start rounded-tile border-2 border-line px-4 py-2 text-stage-label">
            Language: {lang === "ur" ? "اردو (switch to English)" : "English (switch to Urdu)"}
          </button>
        )}
      </header>
      <ul className="flex flex-wrap gap-8">
        {lang && DEMO.map(({ id, title, view, ctx }) => (
          <li key={id} className="flex flex-col gap-3">
            <h2 className="text-stage-label">{title}</h2>
            <div id={id} className="h-[844px] w-[390px] overflow-hidden rounded-phone border-2 border-line">
              <Surface kind="verbi" {...langProps(lang)} className="flex h-full flex-col overflow-y-auto">
                <VerbiScreen view={lang === "ur" ? inUrdu(view) : view} ctx={ctx} onAction={(action) => setLast({ id, action })} />
              </Surface>
            </div>
          </li>
        ))}
      </ul>
    </Surface>
  );
}
