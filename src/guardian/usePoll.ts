"use client";
import { useEffect, useEffectEvent } from "react";

/** Runs `tick` now and then `ms` after each tick settles (never overlapping), until unmount. Polling, not sockets (docs/07). */
export function usePoll(tick: () => Promise<void>, ms = 700) {
  const onTick = useEffectEvent(tick);
  useEffect(() => {
    let alive = true;
    let timer = 0;
    const loop = async () => {
      await onTick().catch(() => {});
      if (alive) timer = window.setTimeout(loop, ms);
    };
    void loop();
    return () => {
      alive = false;
      window.clearTimeout(timer);
    };
  }, [ms]);
}
