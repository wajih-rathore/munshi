"use client";
// D: presenter console on the projector. A fixed 1920x1080 stage scaled to fit (docs/DESIGN.md §5 D): D1 live mirror,
// D2 what the bank received (or the ledger), D3 red-team attacks, D4 reset / ledger in the header.
// Polls GET /api/events (docs/07); ?dev=1 falls back to a local fixture stream when the routes fail.
import { useEffect, useReducer, useRef, useState, useSyncExternalStore, type ReactNode } from "react";
import { MotionConfig, motion } from "motion/react";
import {
  AudioWaveform,
  BellRing,
  Check,
  CircleCheck,
  CircleHelp,
  CircleX,
  Lock,
  Mic,
  MicOff,
  PenLine,
  PhoneIncoming,
  Rewind,
  ShieldAlert,
  ShieldCheck,
  StickyNote,
  Timer,
  TriangleAlert,
  Undo2,
  Volume2,
  WifiOff,
  type LucideIcon,
} from "lucide-react";
import type { VerbiEvent } from "@/lib/contracts";
import { en } from "@/lib/i18n/en";
import { enConsole as t } from "@/lib/i18n/en-guardian-console";
import { Button, Surface, VerbiMark } from "@/ui";
import { usePoll } from "@/guardian/usePoll";
import { Bystander } from "./Bystander";
import {
  applyEvents,
  ATTACKS,
  AttackResult,
  EMPTY_FEED,
  EventsResponse,
  LedgerResponse,
  resetFeed,
  shouldStick,
  type Attack,
  type Feed,
  type LedgerRow,
  type Line,
} from "./feed";
import { FIXTURE_ATTACKS, FIXTURE_LEDGER, playFixture } from "./fixture";

const STAGE = { w: 1920, h: 1080 };
const LIVE_FOR_MS = 5000; // the tally says LIVE while the last event is this fresh

const subscribeResize = (cb: () => void) => {
  window.addEventListener("resize", cb);
  return () => window.removeEventListener("resize", cb);
};
const stageScale = () => Math.min(window.innerWidth / STAGE.w, window.innerHeight / STAGE.h);

type Action = { type: "events"; events: VerbiEvent[] } | { type: "attack"; result: AttackResult } | { type: "reset" };
function reducer(feed: Feed, a: Action): Feed {
  if (a.type === "events") return applyEvents(feed, a.events);
  if (a.type === "attack") return { ...feed, attacks: { ...feed.attacks, [a.result.attack]: a.result } };
  return resetFeed(feed);
}

const getJson = (url: string, init?: RequestInit) =>
  fetch(url, { cache: "no-store", ...init })
    .then((res) => (res.ok ? (res.json() as Promise<unknown>) : null))
    .catch(() => null);

export function ConsoleApp({ dev }: { dev: boolean }) {
  const [feed, dispatch] = useReducer(reducer, EMPTY_FEED);
  const [mode, setMode] = useState<"connecting" | "live" | "offline" | "fixture">("connecting");
  const [fresh, setFresh] = useState(false);
  const [running, setRunning] = useState<Partial<Record<Attack, "running" | "error">>>({});
  const [ledger, setLedger] = useState<LedgerRow[] | "error" | null>(null); // null = show bank requests
  const [resetFailed, setResetFailed] = useState(false);
  const scale = useSyncExternalStore(subscribeResize, stageScale, () => 1);
  const quiet = useRef(0);
  const stopFixture = useRef(() => {});

  useEffect(() => {
    const stop = stopFixture;
    return () => {
      stop.current();
      window.clearTimeout(quiet.current);
    };
  }, []);

  function receive(events: VerbiEvent[]) {
    if (!events.length) return;
    dispatch({ type: "events", events });
    setFresh(true);
    window.clearTimeout(quiet.current);
    quiet.current = window.setTimeout(() => setFresh(false), LIVE_FOR_MS);
  }

  function startFixture() {
    setMode("fixture");
    stopFixture.current();
    stopFixture.current = playFixture(feed.since, receive);
  }

  usePoll(async () => {
    if (mode === "fixture") return;
    const parsed = EventsResponse.safeParse(await getJson(`/api/events?since=${feed.since}`));
    if (parsed.success) {
      setMode("live");
      receive(parsed.data);
    } else if (dev) startFixture();
    else setMode("offline");
  });

  async function attack(a: Attack) {
    setRunning((r) => ({ ...r, [a]: "running" }));
    const body = mode === "fixture" ? await new Promise((ok) => setTimeout(ok, 500)) : await getJson(`/api/redteam/${a}`, { method: "POST" });
    const result = AttackResult.safeParse(body).data ?? (dev ? FIXTURE_ATTACKS[a] : undefined);
    if (result) dispatch({ type: "attack", result });
    setRunning((r) => ({ ...r, [a]: result ? undefined : "error" }));
  }

  async function reset() {
    const ok = mode === "fixture" || (await getJson("/api/demo/reset", { method: "POST" })) !== null || dev;
    setResetFailed(!ok);
    if (!ok) return;
    dispatch({ type: "reset" });
    setRunning({});
    setLedger(null);
    if (mode === "fixture") startFixture();
  }

  async function toggleLedger() {
    if (ledger) return setLedger(null);
    const parsed = LedgerResponse.safeParse(mode === "fixture" ? null : await getJson("/api/bank/transactions?count=6"));
    setLedger(parsed.success ? parsed.data : dev ? FIXTURE_LEDGER : "error");
  }

  const results = ATTACKS.flatMap((a) => feed.attacks[a] ?? []);

  return (
    <MotionConfig reducedMotion="user">
      <Surface kind="console" className="fixed inset-0 grid place-items-center overflow-hidden">
        <div style={{ width: STAGE.w * scale, height: STAGE.h * scale }}>
          <main
            className="flex origin-top-left flex-col gap-6 p-8"
            style={{ width: STAGE.w, height: STAGE.h, transform: `scale(${scale})` }}
          >
            <header className="flex shrink-0 items-center gap-6 border-b-2 border-stage-rule pb-6">
              <VerbiMark size={48} />
              <h1 className="text-stage-title">{t.title}</h1>
              {mode === "offline" ? (
                <span className="flex items-center gap-3 text-stage-label text-stage-text-2">
                  <WifiOff aria-hidden className="size-7" />
                  {t.offline}
                </span>
              ) : (
                <span
                  className={`rounded-stage border-2 px-3 py-1 text-stage-label ${fresh ? "border-tally bg-tally text-white" : "border-stage-text-2 text-stage-text-2"}`}
                >
                  {fresh ? t.live : t.waiting}
                </span>
              )}
              {mode === "fixture" && (
                <span className="rounded-stage border-2 border-dashed border-stage-text-2 px-3 py-1 text-stage-label text-stage-text-2">{t.fixture}</span>
              )}
              <span className="ml-auto text-stage-punch" aria-live="polite">
                {results.length > 0 && t.attacksBlocked(results.filter((r) => r.blocked).length, results.length)}
              </span>
              <Button variant="secondary" onClick={() => void toggleLedger()} className="ml-4">
                {ledger ? t.showRequests : t.showLedger}
              </Button>
              <Button variant="secondary" onClick={() => void reset()}>
                {resetFailed ? t.resetFailed : t.reset}
              </Button>
            </header>

            <div className="grid min-h-0 flex-1 grid-cols-[400px_1fr_600px] gap-8">
              <Panel title={t.bystander}>
                <Bystander screen={feed.screen} />
              </Panel>
              <Panel title={t.hears} footer={<p className="text-stage-label text-stage-text-2">{t.mirrorNote}</p>}>
                <Captions lines={feed.lines} />
              </Panel>
              <Panel title={ledger ? t.ledger : t.bankReceived} footer={<NoAudio feed={feed} />}>
                {ledger ? <Ledger rows={ledger} /> : <BankRequests feed={feed} />}
              </Panel>
            </div>

            <section aria-label={t.attacksLabel} className="h-62 shrink-0">
              <ul className="grid h-full grid-cols-5 gap-6">
                {ATTACKS.map((a) => (
                  <li key={a} className="flex min-w-0 flex-col gap-4">
                    <Button variant="secondary" icon={ATTACK_ICON[a]} onClick={() => void attack(a)} disabled={running[a] === "running"}>
                      {running[a] === "running" ? t.running : t.attacks[a]}
                    </Button>
                    <Verdict result={feed.attacks[a]} failed={running[a] === "error"} />
                  </li>
                ))}
              </ul>
            </section>
          </main>
        </div>
      </Surface>
    </MotionConfig>
  );
}

function Panel({ title, footer, children }: { title: string; footer?: ReactNode; children: ReactNode }) {
  return (
    <section className="flex min-h-0 flex-col gap-4 rounded-stage border-2 border-stage-rule p-6">
      <h2 className="text-stage-title">{title}</h2>
      <div className="flex min-h-0 flex-1 flex-col">{children}</div>
      {footer}
    </section>
  );
}

const EARCON_ICON: Record<string, LucideIcon> = {
  listenStart: Mic,
  listenStop: MicOff,
  understood: Check,
  notUnderstood: CircleHelp,
  warning: TriangleAlert,
  success: CircleCheck,
  failure: CircleX,
  cancelled: Undo2,
  tick: Timer,
  locked: Lock,
  guardianAlert: BellRing,
};
// Coloured by meaning for her: done is good, careful is warn, stopped is stop; the rest stay neutral.
const EARCON_TONE: Record<string, string> = {
  success: "border-good text-good",
  warning: "border-warn text-warn",
  guardianAlert: "border-warn text-warn",
  failure: "border-stop text-stop",
  locked: "border-stop text-stop",
};

function Captions({ lines }: { lines: Line[] }) {
  const list = useRef<HTMLOListElement>(null);
  const stuck = useRef(true);
  useEffect(() => {
    const el = list.current;
    if (!lines.length) stuck.current = true; // Reset: follow new lines again
    if (el && stuck.current) el.scrollTop = el.scrollHeight;
  }, [lines]);
  if (!lines.length) return <p className="text-stage-body text-stage-text-2">{t.quiet}</p>;
  return (
    // Newest at the bottom; scroll up for older lines. They fade at the top instead of being cut mid-glyph.
    <ol
      ref={list}
      tabIndex={0}
      aria-label={t.hears}
      onScroll={(e) => {
        const el = e.currentTarget;
        stuck.current = shouldStick(el.scrollTop, el.scrollHeight, el.clientHeight);
      }}
      className="flex h-full flex-col gap-5 overflow-y-auto pt-24 [&>li:first-child]:mt-auto [mask-image:linear-gradient(to_bottom,transparent,black_6rem)]"
    >
      {lines.map((line) => (
        <motion.li
          key={line.id}
          initial={{ opacity: 0, y: 24 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.2, ease: [0.23, 1, 0.32, 1] }}
          className="text-stage-caption font-medium text-pretty"
        >
          {line.earcons.map((name, i) => {
            const Icon = EARCON_ICON[name] ?? Volume2;
            return (
              <span
                key={i}
                className={`mr-4 inline-flex -translate-y-1 items-center gap-2 rounded-stage border-2 px-3 py-0.5 align-middle text-stage-label ${EARCON_TONE[name] ?? "border-stage-rule text-stage-text-2"}`}
              >
                <Icon aria-hidden className="size-6" />
                {t.earcons[name] ?? name}
              </span>
            );
          })}
          {line.speaker && <span className={`mr-4 ${line.speaker === "user" ? "text-signal" : "font-bold"}`}>{t.speakers[line.speaker]}</span>}
          {line.text}
        </motion.li>
      ))}
    </ol>
  );
}

function BankRequests({ feed }: { feed: Feed }) {
  if (!feed.requests.length) return <p className="text-stage-body text-stage-text-2">{t.noRequests}</p>;
  return (
    // Fills the panel so only requests that reach its bottom edge fade (older ones), never a short list.
    <ol className="flex min-h-0 flex-1 flex-col gap-3 overflow-hidden [mask-image:linear-gradient(to_top,transparent,black_4rem)]">
      {feed.requests.map((r, i) => (
        <motion.li
          key={r.id}
          // A new request gets one slow background fade, never a blink.
          initial={i === 0 ? { backgroundColor: "rgb(244 243 238 / 0.14)" } : false}
          animate={{ backgroundColor: "rgb(244 243 238 / 0)" }}
          transition={{ duration: 1.2, ease: [0.23, 1, 0.32, 1] }}
          className="flex flex-col gap-1 rounded-stage px-3 py-2"
        >
          <h3 className="font-mono text-stage-label text-stage-text-2">{r.type}</h3>
          <dl className="grid grid-cols-[auto_1fr] gap-x-8 font-mono text-stage-body">
            {r.fields.map(([k, v], j) => (
              <div key={j} className="contents">
                <dt className="text-stage-text-2">{k}</dt>
                <dd className="truncate">{v}</dd>
              </div>
            ))}
          </dl>
        </motion.li>
      ))}
    </ol>
  );
}

function NoAudio({ feed }: { feed: Feed }) {
  return (
    <div className="flex flex-col gap-2 border-t-2 border-stage-rule pt-4 text-stage-punch">
      {[
        [feed.audioReceived, t.audio(feed.audioReceived)] as const,
        [feed.transcriptReceived, t.transcript(feed.transcriptReceived)] as const,
      ].map(([received, label]) => (
        <p key={label} className="flex items-center gap-3">
          {received ? <ShieldAlert aria-hidden className="size-9 shrink-0 text-stop" /> : <ShieldCheck aria-hidden className="size-9 shrink-0 text-good" />}
          {label}
        </p>
      ))}
    </div>
  );
}

const day = (ts: string) => new Date(ts).toLocaleDateString("en-GB", { day: "numeric", month: "short" });

function Ledger({ rows }: { rows: LedgerRow[] | "error" }) {
  if (rows === "error") return <p className="text-stage-body text-stage-text-2">{t.ledgerEmpty}</p>;
  return (
    <ul className="flex flex-col gap-4 overflow-hidden">
      {rows.map((tx) => (
        <li key={tx.id} className="grid grid-cols-[96px_1fr_auto] items-baseline gap-4 text-stage-body">
          <span className="text-stage-text-2">{day(tx.ts)}</span>
          <span className="truncate">{tx.counterparty}</span>
          <span className={`font-digits tabular-nums ${tx.direction === "in" ? "text-good" : ""}`}>
            <span aria-hidden>
              {tx.direction === "in" ? "+" : "−"}
              {en.money.rs(tx.amount)}
            </span>
            <span className="sr-only">{(tx.direction === "in" ? en.money.srIn : en.money.srOut)(tx.amount)}</span>
          </span>
        </li>
      ))}
    </ul>
  );
}

const ATTACK_ICON: Record<Attack, LucideIcon> = {
  voice: AudioWaveform,
  tamper: PenLine,
  replay: Rewind,
  memo: StickyNote,
  scamcall: PhoneIncoming,
};

function Verdict({ result, failed }: { result?: AttackResult; failed: boolean }) {
  return (
    <div aria-live="polite" className="flex min-h-0 flex-col gap-1">
      {result ? (
        <>
          <p className={`flex items-center gap-3 text-stage-punch ${result.blocked ? "text-good" : "text-stop"}`}>
            {result.blocked ? <ShieldCheck aria-hidden className="size-9 shrink-0" /> : <ShieldAlert aria-hidden className="size-9 shrink-0" />}
            {result.blocked ? t.blocked : t.passed}
          </p>
          <p className="line-clamp-3 text-stage-label text-stage-text-2">{result.reason}</p>
        </>
      ) : (
        <p className="text-stage-body text-stage-text-2">{failed ? t.runFailed : t.notRun}</p>
      )}
    </div>
  );
}
