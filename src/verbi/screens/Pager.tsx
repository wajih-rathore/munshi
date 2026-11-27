"use client";
import { useRef, useState, useSyncExternalStore, type PointerEvent, type ReactNode } from "react";
import { ArrowLeft, ArrowRight } from "lucide-react";
import { screens as t } from "@/lib/i18n/live";
import { Button, announceLabel } from "@/ui";
import { getSelfVoicing, subscribeSelfVoicing } from "@/verbi/audio/tts";
import { SLOP_PX, releaseOf } from "./gestures";

/**
 * At most three choices at a time (docs/08 principle 4): one page shows, a horizontal swipe turns it either
 * way, Previous and Next (the single-pointer alternative, DESIGN §3.3; both wrap round) turn it, and the new page is spoken.
 */
export function Pager({ pages, initial = 0 }: { pages: ReactNode[]; initial?: number }) {
  const n = pages.length;
  const [page, setPage] = useState(((initial % n) + n) % n);
  const [said, setSaid] = useState("");
  const selfVoicing = useSyncExternalStore(subscribeSelfVoicing, getSelfVoicing, () => true);
  const swipe = useRef({ x: 0, y: 0, dx: 0, dy: 0, id: -1, cancelled: false });

  const turn = (by: number) => {
    const next = (page + by + n) % n;
    const words = t.common.page(next + 1, n);
    setPage(next);
    setSaid(words);
    if (selfVoicing) announceLabel(words, "neutral");
  };

  const handlers = {
    onPointerDown(e: PointerEvent) {
      if (e.isPrimary) swipe.current = { x: e.clientX, y: e.clientY, dx: 0, dy: 0, id: e.pointerId, cancelled: false };
    },
    onPointerMove(e: PointerEvent) {
      const s = swipe.current;
      if (e.pointerId !== s.id) return;
      s.dx = e.clientX - s.x;
      s.dy = e.clientY - s.y;
      // A swipe that starts on a tile must not become that tile's hold-to-act: end the tile's press.
      if (!s.cancelled && Math.abs(s.dx) >= SLOP_PX) {
        s.cancelled = true;
        e.target.dispatchEvent(new window.PointerEvent("pointercancel", { bubbles: true, pointerId: e.pointerId, isPrimary: true }));
      }
    },
    onPointerUp(e: PointerEvent) {
      const s = swipe.current;
      if (e.pointerId !== s.id) return;
      s.id = -1;
      const r = releaseOf({ dx: s.dx, dy: s.dy, ms: 0, talking: false, twoFinger: false });
      if (r === "swipe_left") turn(1);
      else if (r === "swipe_right") turn(-1);
    },
  };

  return (
    <div className="flex flex-1 flex-col gap-6">
      <div className="flex flex-1 touch-pan-y flex-col gap-3" {...handlers}>
        {pages[page]}
      </div>
      <div aria-hidden className="flex justify-center gap-2">
        {pages.map((_, i) => (
          <span key={i} className={`h-1.5 w-8 rounded-full ${i === page ? "bg-fg" : "bg-line"}`} />
        ))}
      </div>
      <p role="status" className="sr-only">
        {said}
      </p>
      <div className="flex flex-col gap-3">
        <Button variant="secondary" icon={ArrowLeft} speakOnTouch onClick={() => turn(-1)}>
          {t.common.previous}
        </Button>
        <Button variant="secondary" icon={ArrowRight} speakOnTouch onClick={() => turn(1)}>
          {t.common.next}
        </Button>
      </div>
    </div>
  );
}
