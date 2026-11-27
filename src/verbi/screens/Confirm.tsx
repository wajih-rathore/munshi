"use client";
import { useRef } from "react";
import { Check, OctagonX, TriangleAlert, X } from "lucide-react";
import { en } from "@/lib/i18n/en";
import { enScreens as t } from "@/lib/i18n/en-screens";
import { Button, Face, NoteChip, ThumbprintGlyph, ThumbprintHold } from "@/ui";
import { CONFIRM_TITLE } from "./arrival";
import { SWIPE_PX } from "./gestures";
import { Strip } from "./Home";
import { notesFor } from "./notes";
import type { ConfirmView, OnAction, Person, VerbiContext } from "./view";

const face = (p: Person, size: "lg" | "xl" = "xl") => <Face name={p.name} photo={p.photo} tone={p.tone} size={size} decorative />;

/** Open mode only: big digits plus the notes you would hand over (docs/08 principle 6). */
function OpenAmount({ amount }: { amount: number }) {
  return (
    <div className="flex flex-col items-center gap-2">
      <p className="font-digits text-v-lg tabular-nums">{en.money.rs(amount)}</p>
      <div aria-hidden className="flex flex-wrap justify-center gap-4 pt-1 pr-3">
        {notesFor(amount).map(({ note, count }) => (
          <NoteChip key={note} value={note} size="md" count={count} />
        ))}
      </div>
    </div>
  );
}

/** Lower half: the signature area. Its states replace the thumbprint in place, so the screen never jumps. */
function Signature({ view, open, onAction }: { view: ConfirmView; open: boolean; onAction: OnAction }) {
  const swipe = useRef({ y: 0, x: 0 });
  const done = (
    <Button size="lg" onClick={() => onAction({ type: "dismiss" })} speakOnTouch className="w-full">
      {t.common.done}
    </Button>
  );
  // Cancel is always one gesture away (docs/08 principle 10).
  const cancel = (
    <Button size="lg" variant="secondary" icon={X} speakOnTouch onClick={() => onAction({ type: "cancel" })} className="w-full">
      {t.common.cancel}
    </Button>
  );
  switch (view.state) {
    case "readback":
    case "mismatch":
    case "ready":
      return (
        <>
          <ThumbprintHold
            size={open ? "md" : "lg"}
            disabled={view.state !== "ready"}
            onConfirm={() => onAction({ type: "hold_complete" })}
            className="flex-1"
          />
          {cancel}
        </>
      );
    case "cooldown":
      // A delay, never a deadline: when it ends, the engine moves on to "ready". Swipe down cancels.
      return (
        <div
          className="flex flex-1 touch-pan-x flex-col items-center justify-end gap-6"
          onPointerDown={(e) => (swipe.current = { x: e.clientX, y: e.clientY })}
          onPointerUp={(e) => {
            const dy = e.clientY - swipe.current.y;
            if (dy >= SWIPE_PX && dy > Math.abs(e.clientX - swipe.current.x) * 1.5) onAction({ type: "cancel" });
          }}
        >
          <p className="flex flex-1 items-center font-digits text-v-xl tabular-nums" aria-hidden>
            {view.secondsLeft}
          </p>
          <p className="sr-only">{t.common.seconds(view.secondsLeft)}</p>
          <p className="text-v-sm text-fg-2">{t.confirm.cooldownHint}</p>
          {cancel}
        </div>
      );
    case "signing":
      return (
        <div className="flex flex-1 flex-col items-center justify-center gap-5 p-4">
          <ThumbprintGlyph size={open ? "md" : "lg"} progress={1} />
          <p className="font-semibold text-(length:--control-text)">{t.confirm.signing}</p>
        </div>
      );
    case "success":
      return (
        <div className="flex flex-1 flex-col items-center justify-end gap-6">
          <Check aria-hidden strokeWidth={3} className={`m-auto text-good ${open ? "size-20" : "size-32"}`} />
          {done}
        </div>
      );
    case "failed":
      return (
        <div className="flex flex-1 flex-col items-center justify-end gap-6 text-center">
          <div className="m-auto flex flex-col items-center gap-4">
            <OctagonX aria-hidden className="size-24 text-stop" />
            <p className="text-v-sm font-semibold">{t.common.nothingLeft}</p>
            <p className="text-v-sm text-pretty text-fg-2">{view.reason}</p>
          </div>
          {done}
        </div>
      );
    case "cancelled":
      return (
        <div className="flex flex-1 flex-col items-center justify-center gap-5 p-4">
          <ThumbprintGlyph size={open ? "md" : "lg"} progress={0} />
          <p className="text-center font-semibold text-balance text-(length:--control-text)">{t.common.nothingLeft}</p>
        </div>
      );
  }
}

/**
 * B3: who (a face, never a name) and what is happening; the signature area fills the lower half.
 * The amount and names are spoken; they appear only in Open mode.
 */
export function Confirm({ view, ctx, onAction }: { view: ConfirmView; ctx: VerbiContext; onAction: OnAction }) {
  const open = ctx.privacy === "open";
  const showAmount = open && view.state !== "failed" && view.state !== "cancelled";
  return (
    <div className="flex flex-1 flex-col">
      <Strip ctx={ctx} />
      <div className="flex flex-1 flex-col gap-4 px-6 pt-2 pb-6">
        <div className="flex flex-col items-center gap-4 text-center">
          {view.state === "mismatch" ? (
            <div className="flex items-center gap-4">
              {face(view.said)}
              <TriangleAlert aria-hidden className="size-16 text-warn" />
              {face(view.payee)}
            </div>
          ) : (
            face(view.payee, showAmount ? "lg" : "xl") // Open mode makes room for the amount and its notes
          )}
          <h1 className={`text-balance ${view.state === "mismatch" ? "text-v-md" : "text-v-lg"}`}>{CONFIRM_TITLE[view.state]}</h1>
          {showAmount && <OpenAmount amount={view.amount} />}
        </div>
        <Signature key={view.state} view={view} open={open} onAction={onAction} />
      </div>
    </div>
  );
}
