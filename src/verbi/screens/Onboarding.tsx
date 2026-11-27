"use client";
import { useEffect, useRef, useState, type ReactNode } from "react";
import { Check, CircleHelp, Hash, Headphones, OctagonX, Pointer, QrCode, Smartphone, Snowflake, TriangleAlert, UserPlus, Users, Vibrate, X } from "lucide-react";
import { onboarding as t, screens, strings } from "@/lib/i18n/live";
import { Button, Face, IconLabel, SpeakOnTouch, ThumbprintGlyph, ThumbprintHold } from "@/ui";
import { playEarcon, type EarconName } from "@/verbi/audio/earcons";
import { haptic, type HapticName } from "@/verbi/audio/haptics";
import { speak } from "@/verbi/audio/tts";
import { Line } from "./Line";
import { rowClass } from "./Menu";
import { TalkSurface } from "./TalkSurface";
import type { OnAction, OnboardingView, VerbiContext } from "./view";

const STEPS: OnboardingView["step"][] = ["language", "reader", "welcome", "listen", "passkey", "guardian", "sounds"];

const Title = ({ children }: { children: string }) => <h1 className="pointer-events-none relative text-v-lg text-balance whitespace-pre-line">{children}</h1>;

const Primary = ({ label, onClick }: { label: string; onClick: () => void }) => (
  <Button size="lg" speakOnTouch onClick={onClick} className="w-full">
    {label}
  </Button>
);

const Choice = ({ label, icon, onActivate }: { label: string; icon: typeof Hash; onActivate: () => void }) => (
  <li>
    <SpeakOnTouch label={label} onActivate={onActivate} className={rowClass}>
      <IconLabel icon={icon} label={label} layout="row" size="lg" />
    </SpeakOnTouch>
  </li>
);

/** Step 1: perform the talk gesture. Holding lights the Line and plays the listening sound. */
function Welcome({ onAction }: { onAction: OnAction }) {
  const [held, setHeld] = useState(false);
  return (
    <>
      <Title>{t.welcome.title}</Title>
      <div className="pointer-events-none relative flex flex-1 items-center">
        <Line phase={held ? "listening" : "idle"} />
      </div>
      <p aria-hidden className="pointer-events-none relative flex flex-col items-center gap-4 text-center text-v-sm">
        <Pointer className="size-14" />
        {t.welcome.hint}
      </p>
      <TalkSurface
        label={`${t.welcome.title}. ${t.welcome.hint}`}
        className="absolute inset-0 focus-visible:-outline-offset-8"
        onAction={(a) => {
          if (a.type === "talk_start") {
            setHeld(true);
            playEarcon("listenStart");
            haptic("listenStart");
          } else if (a.type === "talk_end" || a.type === "talk_toggle") {
            setHeld(false);
            onAction({ type: "next" });
          }
        }}
      />
    </>
  );
}

// Listening is taught by the welcome step's hold; these are the outcomes, each a sound plus a vibration.
const LEGEND: { earcon: EarconName & HapticName; icon: typeof Check; tone: string; word: keyof typeof t.sounds }[] = [
  { earcon: "success", icon: Check, tone: "text-good", word: "done" },
  { earcon: "warning", icon: TriangleAlert, tone: "text-warn", word: "careful" },
  { earcon: "failure", icon: OctagonX, tone: "text-stop", word: "stopped" },
  { earcon: "notUnderstood", icon: CircleHelp, tone: "text-fg", word: "notUnderstood" },
  { earcon: "locked", icon: Snowflake, tone: "text-fg", word: "frozen" },
  { earcon: "guardianAlert", icon: Users, tone: "text-fg", word: "family" },
];

const wait = (ms: number) => new Promise((r) => window.setTimeout(r, ms));

/** Step 5: the sound legend. Each sound plays with its vibration, then its word; the row lights while it plays. */
function Sounds({ onAction }: { onAction: OnAction }) {
  const [current, setCurrent] = useState(-1);
  const [played, setPlayed] = useState(false);
  const alive = useRef(true);
  useEffect(() => {
    alive.current = true;
    return () => void (alive.current = false);
  }, []);

  const play = async () => {
    for (let i = 0; i < LEGEND.length && alive.current; i++) {
      setCurrent(i);
      haptic(LEGEND[i].earcon);
      await wait(playEarcon(LEGEND[i].earcon) + 80); // the sound first, then its word
      await speak(t.sounds[LEGEND[i].word], { interrupt: true });
      await wait(400);
    }
    if (!alive.current) return;
    setCurrent(-1);
    setPlayed(true);
  };
  const playing = current >= 0;

  return (
    <>
      <Title>{t.sounds.title}</Title>
      <ul className="flex flex-1 flex-col justify-center gap-1">
        {LEGEND.map(({ icon: Icon, tone, word }, i) => (
          <li key={word} aria-current={i === current || undefined} className={`flex items-center gap-5 rounded-slab px-4 py-2 ${i === current ? "bg-raised" : ""}`}>
            <Icon aria-hidden className={`size-10 shrink-0 ${tone}`} />
            <span className="text-v-sm font-semibold">{t.sounds[word]}</span>
          </li>
        ))}
      </ul>
      <div className="flex flex-col gap-3">
        {played && (
          <Button variant="quiet" speakOnTouch onClick={() => void play()}>
            {t.sounds.again}
          </Button>
        )}
        <Button size="lg" speakOnTouch disabled={playing} onClick={played ? () => onAction({ type: "next" }) : () => void play()} className="w-full">
          {played ? t.sounds.finish : t.sounds.play}
        </Button>
      </div>
    </>
  );
}

function Passkey({ view, onAction }: { view: Extract<OnboardingView, { step: "passkey" }>; onAction: OnAction }) {
  if (view.status === "idle" || view.status === "failed")
    return (
      <>
        <Title>{t.passkey.title}</Title>
        {view.status === "failed" && <p className="text-v-sm text-fg-2">{t.passkey.failed}</p>}
        <ThumbprintHold
          key={view.status}
          label={view.status === "failed" ? t.passkey.again : t.passkey.idle}
          onConfirm={() => onAction({ type: "hold_complete" })}
          className="flex-1"
        />
      </>
    );
  const done = view.status === "done";
  return (
    <>
      <Title>{t.passkey.title}</Title>
      <div className="flex flex-1 flex-col items-center justify-center gap-5 p-4">
        <ThumbprintGlyph progress={1} tone={done ? "good" : "primary"} />
        <p className="font-semibold text-(length:--control-text)">{done ? t.passkey.done : t.passkey.creating}</p>
      </div>
      {done && <Primary label={screens.common.continue} onClick={() => onAction({ type: "next" })} />}
    </>
  );
}

function Guardian({ view, ctx, onAction }: { view: Extract<OnboardingView, { step: "guardian" }>; ctx: VerbiContext; onAction: OnAction }) {
  const back = (
    <Button variant="quiet" speakOnTouch onClick={() => onAction({ type: "dismiss" })}>
      {screens.common.back}
    </Button>
  );
  switch (view.pairing) {
    case "choose":
      return (
        <>
          <Title>{t.guardian.title}</Title>
          <div className="flex flex-1 items-center justify-center">
            <span aria-hidden className="grid size-32 place-items-center rounded-full border-4 border-dashed border-line">
              <UserPlus className="size-14 text-fg-2" />
            </span>
          </div>
          <ul className="flex flex-col gap-3">
            <Choice label={t.guardian.qr} icon={QrCode} onActivate={() => onAction({ type: "pair", how: "qr" })} />
            <Choice label={t.guardian.code} icon={Hash} onActivate={() => onAction({ type: "pair", how: "code" })} />
          </ul>
        </>
      );
    case "qr":
      return (
        <>
          <Title>{t.guardian.qrTitle}</Title>
          <div className="flex flex-1 items-center justify-center">
            {/* Scanners need dark modules on light: the one light area on Verbi, static, never flashing. */}
            {view.qrSrc && (
              // eslint-disable-next-line @next/next/no-img-element -- a data URL or API image, not an optimisable asset
              <img src={view.qrSrc} alt={t.guardian.qrAlt} width={240} height={240} className="size-60 rounded-card bg-fg p-4" />
            )}
          </div>
          {back}
        </>
      );
    case "code":
      return (
        <>
          <Title>{t.guardian.codeTitle}</Title>
          <div className="flex flex-1 items-center justify-center">
            <p className="text-center font-digits text-v-xl tracking-wide tabular-nums">
              <span aria-hidden>{view.code.replace(/(\d{3})(?=\d)/g, "$1 ")}</span>
              <span className="sr-only">{view.code.split("").join(" ")}</span>
            </p>
          </div>
          {back}
        </>
      );
    case "paired": {
      const g = ctx.guardian;
      return (
        <>
          <div className="flex flex-1 flex-col items-center justify-center gap-6 text-center">
            {g && <Face name={g.name} photo={g.photo} tone={g.tone} size="xl" decorative />}
            <h1 className="text-v-lg text-balance">{g ? strings.status.guardianOn(g.name) : t.guardian.title}</h1>
          </div>
          <Primary label={screens.common.continue} onClick={() => onAction({ type: "next" })} />
        </>
      );
    }
  }
}

/**
 * B1: a 30-second walkthrough, one gesture per step (docs/08 principle 12): hold to talk, pick how private
 * things reach you, sign with the thumbprint (creates the passkey), add a guardian, hear the sounds.
 */
export function Onboarding({ view, ctx, onAction }: { view: OnboardingView; ctx: VerbiContext; onAction: OnAction }) {
  const index = STEPS.indexOf(view.step);
  let body: ReactNode;
  switch (view.step) {
    case "language":
      body = (
        <>
          <Title>{t.language.title}</Title>
          {/* No shared icon: each name, in its own script, is what tells the two apart. One aligned list. */}
          <ul className="flex flex-1 flex-col justify-end gap-3">
            {(["ur", "en"] as const).map((lang) => (
              <li key={lang} lang={lang}>
                <Button size="lg" variant="secondary" speakOnTouch onClick={() => onAction({ type: "set_lang", lang })} className="w-full">
                  {lang === "ur" ? t.language.urdu : t.language.english}
                </Button>
              </li>
            ))}
          </ul>
        </>
      );
      break;
    case "reader":
      body = (
        <>
          <Title>{t.reader.title}</Title>
          <ul className="flex flex-1 flex-col justify-end gap-3">
            <Choice label={t.reader.yes} icon={Check} onActivate={() => onAction({ type: "set_screen_reader", on: true })} />
            <Choice label={t.reader.no} icon={X} onActivate={() => onAction({ type: "set_screen_reader", on: false })} />
          </ul>
        </>
      );
      break;
    case "welcome":
      body = <Welcome onAction={onAction} />;
      break;
    case "listen":
      body = (
        <>
          <Title>{t.listen.title}</Title>
          <ul className="flex flex-1 flex-col justify-end gap-3">
            <Choice label={t.listen.earphones} icon={Headphones} onActivate={() => onAction({ type: "choose_audio", audio: "earphones" })} />
            <Choice label={t.listen.phone} icon={Smartphone} onActivate={() => onAction({ type: "choose_audio", audio: "phone" })} />
            <Choice label={t.listen.vibration} icon={Vibrate} onActivate={() => onAction({ type: "choose_audio", audio: "vibration" })} />
          </ul>
        </>
      );
      break;
    case "passkey":
      body = <Passkey view={view} onAction={onAction} />;
      break;
    case "guardian":
      body = <Guardian view={view} ctx={ctx} onAction={onAction} />;
      break;
    case "sounds":
      body = <Sounds onAction={onAction} />;
      break;
  }
  return (
    <div className="relative flex flex-1 flex-col gap-6 px-6 pt-4 pb-6">
      <div className="relative z-10 flex min-h-touch items-center justify-between gap-3">
        <p className="sr-only">{screens.common.step(index + 1, STEPS.length)}</p>
        <div aria-hidden className="flex gap-2">
          {STEPS.map((s, i) => (
            <span key={s} className={`h-1.5 w-6 rounded-full ${i <= index ? "bg-fg" : "bg-line"}`} />
          ))}
        </div>
        <Button variant="quiet" speakOnTouch onClick={() => onAction({ type: "skip" })}>
          {screens.common.skip}
        </Button>
      </div>
      {body}
    </div>
  );
}
