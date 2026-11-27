"use client";
import { useEffect, useRef, useState, type ReactNode } from "react";
import { ChevronDown, ClipboardPaste, Mic, Quote, ShieldAlert, ShieldCheck, TriangleAlert, X } from "lucide-react";
import { screens as t } from "@/lib/i18n/live";
import { ACTIONS, Button, IconLabel, SpeakOnTouch } from "@/ui";
import { getSelfVoicing, speak } from "@/verbi/audio/tts";
import { Strip } from "./Home";
import { Line } from "./Line";
import { Header, rowClass } from "./Menu";
import type { OnAction, Verdict, VerbiContext, VerbiView } from "./view";

type ScamView = Extract<VerbiView, { screen: "scam" }>;

const MAX_PASTE = 2000; // a message, not a document; the server validates again

const VERDICT = {
  scam: { icon: ShieldAlert, tone: "text-stop" },
  suspicious: { icon: TriangleAlert, tone: "text-warn" },
  ok: { icon: ShieldCheck, tone: "text-good" },
} as const satisfies Record<Verdict, unknown>;

/** B7: paste a message or play a voice note; the verdict quotes the outside text, never obeys it. */
export function ScamXray({ view, ctx, onAction, level }: { view: ScamView; ctx: VerbiContext; onAction: OnAction; level?: () => number }) {
  const [hint, setHint] = useState("");

  const paste = async () => {
    // Clipboard read needs this tap's user activation, so it happens here, not in the engine.
    const text = ((await navigator.clipboard?.readText().catch(() => "")) ?? "").trim().slice(0, MAX_PASTE);
    if (text) return onAction({ type: "check_text", text });
    setHint(t.scam.emptyClipboard);
    if (getSelfVoicing()) void speak(t.scam.emptyClipboard, { interrupt: true }); // a screen reader reads the status
  };

  if (view.state === "verdict") {
    const { icon: Icon, tone } = VERDICT[view.verdict];
    return (
      <div className="flex min-h-0 flex-1 flex-col">
        <Strip ctx={ctx} />
        <div className="flex min-h-0 flex-1 flex-col gap-6 px-6 pt-6 pb-6">
          {/* The verdict and its reasons come first; the quote takes the room left. This scrolls only if even that won't fit. */}
          <MoreBelow className="items-center gap-4 text-center">
            <Icon aria-hidden className={`size-16 shrink-0 ${tone}`} />
            <h1 className="text-v-lg text-balance">{t.scam.verdict[view.verdict]}</h1>
            <ul className="flex flex-col gap-3 text-start">
              {view.reasons.slice(0, 2).map((r) => (
                <li key={r} className="text-v-sm text-pretty">
                  {r}
                </li>
              ))}
            </ul>
            {/* Private mode: the full message is in the spoken verdict, at the ear; the screen masks its numbers. */}
            <figure className="flex min-h-26 w-full flex-col overflow-hidden rounded-card border-2 border-line text-start">
              <figcaption className="sr-only">{t.scam.quote}</figcaption>
              <MoreBelow className="p-4">
                <blockquote dir="auto" className="text-v-sm text-pretty break-words">
                  <Quote aria-hidden className="me-2 inline size-7 align-baseline text-fg-2" />
                  {ctx.privacy === "open" ? view.quote : maskDigits(view.quote)}
                </blockquote>
              </MoreBelow>
            </figure>
          </MoreBelow>
          <div className="flex flex-col gap-3">
            <Button
              variant="secondary"
              icon={ACTIONS.check.icon}
              earcon={ACTIONS.check.earcon}
              speakOnTouch
              onClick={() => onAction({ type: "pick", action: "check" })}
            >
              {t.scam.another}
            </Button>
            <Button size="lg" speakOnTouch onClick={() => onAction({ type: "dismiss" })}>
              {t.common.done}
            </Button>
          </div>
        </div>
      </div>
    );
  }

  if (view.state === "input") {
    return (
      <div className="flex flex-1 flex-col">
        <Strip ctx={ctx} />
        <div className="flex flex-1 flex-col gap-6 px-6 pt-4 pb-6">
          <Header title={t.scam.title} onAction={onAction} />
          <ul className="flex flex-col gap-3">
            <li>
              <SpeakOnTouch label={t.scam.paste} earcon={ACTIONS.check.earcon} onActivate={() => void paste()} className={rowClass}>
                <IconLabel icon={ClipboardPaste} label={t.scam.paste} layout="row" size="lg" />
              </SpeakOnTouch>
            </li>
            <li>
              <SpeakOnTouch label={t.scam.voiceNote} earcon="listenStart" onActivate={() => onAction({ type: "voice_note" })} className={rowClass}>
                <IconLabel icon={Mic} label={t.scam.voiceNote} layout="row" size="lg" />
              </SpeakOnTouch>
            </li>
          </ul>
          <p role="status" className="text-v-sm text-pretty text-fg-2">
            {hint}
          </p>
        </div>
      </div>
    );
  }

  // listening (a voice note played aloud) or analysing: the Line carries the state.
  const listening = view.state === "listening";
  return (
    <div className="flex flex-1 flex-col">
      <Strip ctx={ctx} />
      <div className="flex flex-1 flex-col items-center px-6 pb-6 text-center">
        <h1 className="sr-only">{t.scam.title}</h1>
        <div className="flex w-full flex-1 flex-col justify-center gap-6">
          <Line phase={listening ? "listening" : "thinking"} level={level} />
          <p className="text-v-md text-balance">{listening ? t.scam.listening : t.scam.analysing}</p>
        </div>
        {listening && (
          <Button size="lg" variant="secondary" icon={X} speakOnTouch onClick={() => onAction({ type: "cancel" })} className="w-full">
            {t.common.cancel}
          </Button>
        )}
      </div>
    </div>
  );
}

/** Amounts and phone numbers in a quoted message, for Private mode: "Rs 25,000 to 0300-1234567" → "Rs ••• to •••". */
export const maskDigits = (text: string) => text.replace(/\p{Nd}(?:[\p{Nd},.\-\s]*\p{Nd})?/gu, "•••");

/** A scroller that shows a down-arrow cue while more is below its fold (the quote, or a verdict too long to fit). */
function MoreBelow({ className, children }: { className: string; children: ReactNode }) {
  const scroller = useRef<HTMLDivElement>(null);
  const [scrolls, setScrolls] = useState(false);
  const [more, setMore] = useState(false);
  useEffect(() => {
    const el = scroller.current!;
    const check = () => {
      setScrolls(el.scrollHeight > el.clientHeight + 1);
      setMore(el.scrollTop + el.clientHeight < el.scrollHeight - 1);
    };
    const sizes = new ResizeObserver(check); // the room and the content (late fonts, language) both change it
    for (const box of [el, ...el.children]) sizes.observe(box);
    el.addEventListener("scroll", check, { passive: true });
    return () => {
      sizes.disconnect();
      el.removeEventListener("scroll", check);
    };
  }, []);
  return (
    <div className="relative flex min-h-0 w-full flex-1 flex-col">
      {/* Focusable while it scrolls, so a keyboard can scroll it too. */}
      <div ref={scroller} tabIndex={scrolls ? 0 : undefined} className={`flex min-h-0 flex-col overflow-y-auto overscroll-contain ${className}`}>
        {children}
      </div>
      {more && (
        <div aria-hidden className="pointer-events-none absolute inset-x-0 bottom-0 flex justify-center bg-linear-to-t from-canvas from-40% pt-8">
          <ChevronDown className="size-10 text-fg" strokeWidth={2.5} />
        </div>
      )}
    </div>
  );
}
