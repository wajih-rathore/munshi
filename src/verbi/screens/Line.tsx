"use client";
// The Line: Verbi's one visual (docs/DESIGN.md §5 B2). It listens, thinks and speaks; it never shows text.
import { useEffect, useRef } from "react";

export type LinePhase = "idle" | "listening" | "thinking" | "speaking" | "error";

const FRAME_MS = 1000 / 30; // ≤ 30 fps
const POINTS = 48;
const STROKE = 10;
const SHORT = 240; // idle, thinking and error width: big enough to read as the centre of the screen

/**
 * `level` returns 0..1: mic RMS while listening, the speech envelope while speaking (the engine supplies it
 * from an AnalyserNode / TTS boundary events). Without it the line moves on its own, gently.
 */
export function Line({ phase, level, className = "" }: { phase: LinePhase; level?: () => number; className?: string }) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const live = useRef({ phase, level });

  useEffect(() => {
    live.current = { phase, level };
  });

  useEffect(() => {
    const el = canvas.current;
    const ctx = el?.getContext("2d");
    if (!el || !ctx) return;
    const css = getComputedStyle(el);
    const colour = (name: string) => css.getPropertyValue(name).trim();
    const COLOUR = { idle: colour("--fg-2"), listening: colour("--primary"), thinking: colour("--fg"), speaking: colour("--fg"), error: colour("--warn") };
    const still = matchMedia("(prefers-reduced-motion: reduce)");
    let raf = 0;
    let last = 0;
    let amp = 0; // smoothed amplitude, y = 0.8y + 0.2·level
    let width = SHORT;

    const draw = (now: number) => {
      raf = requestAnimationFrame(draw);
      if (now - last < FRAME_MS) return;
      last = now;
      const dpr = devicePixelRatio || 1;
      const w = el.clientWidth;
      const h = el.clientHeight;
      if (el.width !== Math.round(w * dpr)) el.width = Math.round(w * dpr);
      if (el.height !== Math.round(h * dpr)) el.height = Math.round(h * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, w, h);

      const { phase: p, level: lv } = live.current;
      const calm = still.matches;
      const t = calm ? 0 : now;
      const breath = 0.5 - 0.5 * Math.cos((2 * Math.PI * t) / 6000); // 0 → 1 → 0 over --dur-breathe
      const full = w - 48;
      // Idle breathes in length too (±8 px per end), so a still screen still reads as alive.
      const target = p === "listening" || p === "speaking" ? full : p === "idle" && !calm ? SHORT - 16 + 32 * breath : SHORT;
      width = calm ? target : width + (target - width) * 0.3; // ≈ 200 ms to settle
      const x0 = (w - width) / 2;
      const mid = h / 2;

      ctx.lineCap = "round";
      ctx.lineJoin = "round";
      ctx.lineWidth = STROKE;
      ctx.strokeStyle = COLOUR[p];
      ctx.globalAlpha = 1;

      if (p === "idle" || p === "error") {
        // Idle breathes 0.65 ↔ 1 over 6 s; reduced motion holds 0.8. Error is static.
        ctx.globalAlpha = p === "error" ? 1 : calm ? 0.8 : 0.65 + 0.35 * breath;
        segment(ctx, x0, x0 + width, mid);
        return;
      }

      if (p === "thinking") {
        ctx.globalAlpha = calm ? 0.8 : 0.4;
        segment(ctx, x0, x0 + width, mid);
        if (calm) return;
        // A brighter 32 px segment sweeps across and back every 2400 ms.
        const k = 0.5 - 0.5 * Math.cos((2 * Math.PI * t) / 2400);
        const s = x0 + k * (width - 32);
        ctx.globalAlpha = 1;
        segment(ctx, s, s + 32, mid);
        return;
      }

      // Listening and speaking: a wave with pinned ends. Speaking without a level breathes over 2 s.
      const raw = lv ? Math.min(1, Math.max(0, lv())) : p === "listening" ? 0.35 + 0.25 * Math.sin(t / 310) * Math.sin(t / 970) : 0.25 - 0.2 * Math.cos((2 * Math.PI * t) / 2000);
      amp = calm ? 0 : 0.8 * amp + 0.2 * raw;
      const reach = p === "listening" ? 72 : 40;
      ctx.beginPath();
      for (let i = 0; i <= POINTS; i++) {
        const u = i / POINTS;
        const pin = Math.sin(Math.PI * u); // 0 at both ends
        const y = mid + amp * reach * pin * Math.sin(u * 5.5 * Math.PI + t / 180) * (0.6 + 0.4 * Math.sin(u * 2.3 * Math.PI - t / 410));
        const x = x0 + u * width;
        if (i === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      }
      ctx.stroke();
    };
    raf = requestAnimationFrame(draw);
    return () => cancelAnimationFrame(raf);
  }, []);

  return <canvas ref={canvas} aria-hidden className={`block h-40 w-full ${className}`} />;
}

function segment(ctx: CanvasRenderingContext2D, from: number, to: number, y: number) {
  ctx.beginPath();
  ctx.moveTo(from, y);
  ctx.lineTo(to, y);
  ctx.stroke();
}
