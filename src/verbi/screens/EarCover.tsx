"use client";
import { Smartphone, X } from "lucide-react";
import { enScreens as t } from "@/lib/i18n/en-screens";
import { Button, Surface } from "@/ui";

/**
 * Ear mode: covers the screen while a private line waits for the ear or plays there, so a cheek on the glass presses
 * nothing underneath (B2 would start listening). The line itself is sound only; nothing private is shown.
 */
export function EarCover({ playing, onCancel }: { playing: boolean; onCancel: () => void }) {
  return (
    <Surface
      kind="verbi"
      className="fixed inset-0 z-50 flex touch-none flex-col items-center gap-6 px-6 pt-[calc(4rem+env(safe-area-inset-top))] pb-[calc(1.5rem+env(safe-area-inset-bottom))] text-center"
    >
      <Smartphone aria-hidden className="size-20" />
      <h1 role="status" data-ear={playing ? "playing" : "waiting"} className="text-v-lg text-balance">
        {playing ? t.ear.playing : t.ear.hold}
      </h1>
      <div className="mt-auto w-full">
        <Button size="lg" variant="secondary" icon={X} speakOnTouch onClick={onCancel} className="w-full">
          {t.common.cancel}
        </Button>
      </div>
    </Surface>
  );
}
