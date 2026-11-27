"use client";
import { motion, useReducedMotion } from "motion/react";

const EASE_OUT = [0.23, 1, 0.32, 1] as const;
// Where B2's idle Line rests: 120 × 6 px, centred, at 45% of the height (docs/DESIGN.md §5 B2).
const LINE_W = 120;
const LINE_H = 6;
const LINE_Y = 0.45;

/**
 * A1 → B2, the app's one authored moment (docs/DESIGN.md §5 A1): the slab, a piece of Verbi's night, grows to fill
 * the screen while its yellow bar travels to where B2's Line rests. Reduced motion: a 200 ms crossfade.
 * `onDone` fires once the screen is fully night, so the route change underneath is invisible.
 */
export function VerbiLaunch({ slab, mark, onDone }: { slab: DOMRect; mark: DOMRect; onDone: () => void }) {
  const reduce = useReducedMotion();
  const w = window.innerWidth;
  const h = window.innerHeight;
  const from = `inset(${slab.top}px ${w - slab.right}px ${h - slab.bottom}px ${slab.left}px round 24px)`;
  // VerbiMark's bar is 24 × 6 of its 40-unit box, centred on the mark.
  const bar = {
    x: mark.left + mark.width / 2 - w / 2,
    y: mark.top + mark.height / 2 - h * LINE_Y,
    scaleX: (mark.width * 0.6) / LINE_W,
    scaleY: (mark.height * 0.15) / LINE_H,
  };
  const transition = { duration: reduce ? 0.2 : 0.4, ease: EASE_OUT };
  return (
    <motion.div
      aria-hidden
      className="fixed inset-0 z-20 bg-void"
      initial={reduce ? { opacity: 0 } : { clipPath: from }}
      animate={reduce ? { opacity: 1 } : { clipPath: "inset(0px 0px 0px 0px round 0px)" }}
      transition={transition}
      onAnimationComplete={onDone}
    >
      <motion.div
        className="absolute left-1/2 rounded-full bg-rule"
        style={{ top: `${LINE_Y * 100}%`, width: LINE_W, height: LINE_H, marginLeft: -LINE_W / 2, marginTop: -LINE_H / 2 }}
        initial={reduce ? false : bar}
        animate={{ x: 0, y: 0, scaleX: 1, scaleY: 1 }}
        transition={transition}
      >
        {/* the user's yellow fades to the idle Line's grey on the way */}
        <motion.div className="size-full rounded-full bg-signal" initial={{ opacity: reduce ? 0 : 1 }} animate={{ opacity: 0 }} transition={transition} />
      </motion.div>
    </motion.div>
  );
}
