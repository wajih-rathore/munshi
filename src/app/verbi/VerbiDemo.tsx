"use client";
// Until the dialogue engine is wired in, /verbi shows the home screen; ?dev=1 adds a switcher over every demo view.
import { useState } from "react";
import { VerbiShell } from "@/verbi/screens/VerbiShell";
import { DEMO } from "@/verbi/screens/demo";
import type { VerbiAction } from "@/verbi/screens/view";

export function VerbiDemo({ dev }: { dev: boolean }) {
  const [index, setIndex] = useState(DEMO.findIndex((d) => d.id === "b2-idle"));
  const [last, setLast] = useState<VerbiAction | null>(null);
  const { view, ctx } = DEMO[index];
  return (
    <>
      <VerbiShell view={view} ctx={ctx} onAction={setLast} />
      {dev && (
        // Dev-only tooling, labelled inline on purpose (not user-facing).
        <div className="fixed bottom-0 left-0 z-20 flex max-w-full flex-col gap-1 bg-raised/90 p-2 text-caption text-fg">
          <label className="flex items-center gap-2">
            View
            <select value={index} onChange={(e) => setIndex(Number(e.target.value))} className="max-w-64 bg-canvas p-1">
              {DEMO.map((d, i) => (
                <option key={d.id} value={i}>
                  {d.title}
                </option>
              ))}
            </select>
          </label>
          <output className="font-mono">Last action: {last ? JSON.stringify(last) : "none"}</output>
        </div>
      )}
    </>
  );
}
