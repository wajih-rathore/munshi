"use client";
// Dev-only review page: every Verbi screen in every state, each in a 390×844 phone frame. Labels are inline (not user-facing).
import { useState } from "react";
import { Surface } from "@/ui";
import { VerbiScreen } from "@/verbi/screens/VerbiScreen";
import { DEMO } from "@/verbi/screens/demo";
import type { VerbiAction } from "@/verbi/screens/view";

export function Screens() {
  const [last, setLast] = useState<{ id: string; action: VerbiAction } | null>(null);
  return (
    <Surface kind="console" className="flex min-h-dvh flex-col gap-8 p-8">
      <header className="flex flex-col gap-2">
        <h1 className="text-stage-title">Verbi screens</h1>
        <p className="text-stage-body text-fg-2">
          {DEMO.length} states. Last action: <output className="font-mono">{last ? `${last.id} → ${JSON.stringify(last.action)}` : "none"}</output>
        </p>
      </header>
      <ul className="flex flex-wrap gap-8">
        {DEMO.map(({ id, title, view, ctx }) => (
          <li key={id} className="flex flex-col gap-3">
            <h2 className="text-stage-label">{title}</h2>
            <div id={id} className="h-[844px] w-[390px] overflow-hidden rounded-phone border-2 border-line">
              <Surface kind="verbi" className="flex h-full flex-col overflow-y-auto">
                <VerbiScreen view={view} ctx={ctx} onAction={(action) => setLast({ id, action })} />
              </Surface>
            </div>
          </li>
        ))}
      </ul>
    </Surface>
  );
}
