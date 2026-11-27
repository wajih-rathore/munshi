"use client";
// Family Guard on the guardian's phone: C2 home (watching) and C1 alert (incoming, blocked, allowed, expired).
// Polls GET /api/guard/pending and answers with POST /api/guard/decision (docs/07). ?dev=1 adds a local demo driver.
import { useEffect, useEffectEvent, useReducer, useRef, useState, type RefObject } from "react";
import { MotionConfig, motion } from "motion/react";
import {
  Ban,
  Banknote,
  BellRing,
  Check,
  Clock,
  Moon,
  Phone,
  RotateCcw,
  ShieldCheck,
  TriangleAlert,
  User,
  UserPlus,
  Users,
  WifiOff,
  type LucideIcon,
} from "lucide-react";
import { BANK_NAME } from "@/config/app";
import { enCoreLib } from "@/lib/i18n/en-core-lib";
import { GuardianSchema } from "@/lib/guardian";
import { enGuardian as t } from "@/lib/i18n/en-guardian-console";
import { Amount, BankMark, Button, Card, Face, ListRow, Surface, ThumbprintHold } from "@/ui";
import { DEMO_FACES } from "@/ui/faces";
import { playEarcon, unlockAudio } from "@/verbi/audio/earcons";
import { haptic } from "@/verbi/audio/haptics";
import { GUARD_IDLE, guardReducer, guardianReasons, isFinal, PendingResponse, type Alert, type Outcome, type Past, type PendingIntent, type ReasonKey } from "./alert";
import { usePoll } from "./usePoll";

// shortcut: one fixed pairing (the demo's Ammi); her number comes from the bank app (GET /api/account/guardian), this placeholder until then.
const PARENT = { calledAs: "Ammi", fullName: "Nasreen Akhtar", photo: DEMO_FACES.nasreen, tel: "tel:+920000000000" };
const DEMO_ID = "demo-";

const REASON_ICON: Record<Exclude<ReasonKey, "newPayee">, LucideIcon> = {
  large: Banknote,
  onCall: Phone,
  scam: TriangleAlert,
  lateNight: Moon,
  failedBefore: RotateCcw,
  helper: Users,
};

const ring = () => {
  playEarcon("guardianAlert");
  haptic("guardianAlert");
};

/** A phone notification when the page is in the background (public/sw.js shows it; tapping opens /guardian). */
async function notify(body: string) {
  if (document.visibilityState === "visible") return; // the page itself is ringing
  if (typeof Notification === "undefined" || Notification.permission !== "granted") return;
  // renotify: a new request buzzes again even if an old alert with the same tag is still in the tray.
  const options = { body, tag: "family-guard", renotify: true, icon: "/icon-192.png" };
  const reg = await navigator.serviceWorker?.getRegistration();
  if (reg?.active) return reg.showNotification(t.alertTitle, options);
  try {
    new Notification(t.alertTitle, options);
  } catch {}
}

export function GuardianApp({ dev }: { dev: boolean }) {
  const [state, dispatch] = useReducer(guardReducer, GUARD_IDLE);
  const [online, setOnline] = useState<boolean | null>(null);
  const [alertsOn, setAlertsOn] = useState(false);
  const [tel, setTel] = useState(PARENT.tel);
  const demo = useRef<PendingIntent[]>([]);
  const heading = useRef<HTMLHeadingElement>(null);

  useEffect(() => {
    fetch("/api/account/guardian", { cache: "no-store" })
      .then((res) => res.json())
      .then((data) => {
        const g = GuardianSchema.safeParse(data);
        if (g.success && g.data.phone) setTel(`tel:${g.data.phone}`);
      })
      .catch(() => {}); // no server: the placeholder stays
  }, []);

  usePoll(async () => {
    const server = await fetch("/api/guard/pending", { cache: "no-store" })
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => PendingResponse.safeParse(data).data ?? null)
      .catch(() => null);
    setOnline(server !== null);
    // Without the server (and outside dev), keep what is on screen: a network blip must not expire an alert.
    if (server || dev) dispatch({ type: "pending", list: [...(server ?? []), ...demo.current], at: Date.now() });
  });

  const { alert, history } = state;
  const alertId = alert?.intent.id;
  const view = !alert ? "home" : alert.phase === "sending" ? "incoming" : alert.phase;

  const onArrive = useEffectEvent(() => {
    if (state.alert?.phase !== "incoming") return;
    ring();
    void notify(t.notifyBody(PARENT.calledAs));
  });
  const stillWaiting = useEffectEvent(() => state.alert?.phase === "incoming");
  useEffect(() => {
    if (!alertId) return;
    onArrive();
    const again = window.setTimeout(() => stillWaiting() && ring(), 30_000); // one repeat if unanswered, then silence
    return () => window.clearTimeout(again);
  }, [alertId]);

  // Each view change moves focus to the new heading, like a route change (not on first load).
  const shown = useRef(view);
  useEffect(() => {
    if (shown.current !== view || view !== "home") heading.current?.focus();
    shown.current = view;
  }, [view, alertId]);

  async function decide(decision: "block" | "allow") {
    if (alert?.phase !== "incoming") return;
    const id = alert.intent.id;
    dispatch({ type: "send" });
    const status = id.startsWith(DEMO_ID)
      ? 200
      : await fetch("/api/guard/decision", {
          method: "POST",
          headers: { "content-type": "application/json" },
          body: JSON.stringify({ intentId: id, decision }),
        })
          .then((res) => res.status)
          .catch(() => 0);
    if (status >= 200 && status < 300) {
      demo.current = demo.current.filter((i) => i.id !== id);
      if (decision === "block") playEarcon("understood"); // the thumbprint plays its own on allow
      dispatch({ type: "decided", outcome: decision === "block" ? "blocked" : "allowed", at: Date.now() });
    } else if (status === 404 || status === 409) {
      dispatch({ type: "decided", outcome: "expired", at: Date.now() }); // gone, or already decided elsewhere
    } else {
      dispatch({ type: "failed" });
    }
  }

  async function turnOn() {
    unlockAudio(); // the first tap unlocks sound and vibration for later alerts
    haptic("activate");
    setAlertsOn(true);
    if (typeof Notification !== "undefined" && Notification.permission === "default") await Notification.requestPermission().catch(() => {});
    await navigator.wakeLock?.request("screen").catch(() => {}); // shortcut: not re-acquired after the tab is hidden
  }

  function simulate() {
    unlockAudio();
    const r = enCoreLib.risk;
    demo.current = [
      ...demo.current,
      {
        id: `${DEMO_ID}${Date.now()}`,
        amount: 50_000,
        payeeName: "Bilal Ahmed",
        accountTitle: "BILAL AHMED",
        accountTail: "9032",
        risk: { reasons: [r.newPayee, r.muchLarger, r.onCall, r.scamWords] },
      },
    ];
  }

  return (
    <MotionConfig reducedMotion="user">
      <Surface kind="guardian" safe className="flex min-h-dvh flex-col">
        <main className="mx-auto flex w-full max-w-[430px] flex-1 flex-col gap-4 px-6 pt-2 pb-8">
          <header className="flex min-h-tap items-center gap-3">
            <BankMark />
            <h1 className="flex-1 text-title">{t.header(PARENT.calledAs)}</h1>
            <Connection online={online} dev={dev} />
          </header>

          {!alert ? (
            <Home heading={heading} history={history} alertsOn={alertsOn} onTurnOn={turnOn} />
          ) : isFinal(alert.phase) ? (
            <OutcomeView alert={alert} outcome={alert.phase} heading={heading} onBack={() => dispatch({ type: "dismiss" })} />
          ) : (
            <AlertView alert={alert} tel={tel} heading={heading} onBlock={() => void decide("block")} onAllow={() => void decide("allow")} />
          )}

          {dev && (
            <section aria-label={t.demoDriver} className="mt-auto flex flex-col gap-2 border-t-2 border-divider pt-4">
              <p className="text-caption text-fg-2">{t.demoDriver}</p>
              <div className="grid grid-cols-2 gap-3">
                <Button variant="secondary" onClick={simulate}>
                  {t.dev.simulate}
                </Button>
                <Button variant="quiet" onClick={() => (demo.current = [])}>
                  {t.dev.expire}
                </Button>
              </div>
            </section>
          )}
        </main>
      </Surface>
    </MotionConfig>
  );
}

function Connection({ online, dev }: { online: boolean | null; dev: boolean }) {
  if (online === null) return null;
  return online ? (
    <span className="flex items-center gap-2 text-caption">
      <span aria-hidden className="size-2.5 rounded-full bg-good" />
      {t.live}
    </span>
  ) : (
    <span className="flex items-center gap-2 text-caption text-fg-2">
      <WifiOff aria-hidden className="size-5" />
      {dev ? t.demo : t.offline}
    </span>
  );
}

type HeadingRef = RefObject<HTMLHeadingElement | null>;

function Home({ heading, history, alertsOn, onTurnOn }: { heading: HeadingRef; history: Past[]; alertsOn: boolean; onTurnOn: () => void }) {
  return (
    <>
      <section className="flex flex-col gap-6 pt-4">
        <div className="flex items-center gap-4">
          <Face name={PARENT.fullName} photo={PARENT.photo} size="xl" />
          <div className="flex min-w-0 flex-col gap-1">
            <h2 ref={heading} tabIndex={-1} className="text-headline text-balance outline-none">
              {PARENT.calledAs}
            </h2>
            <p className="text-caption text-fg-2">{t.linked(PARENT.fullName, BANK_NAME)}</p>
          </div>
        </div>
        <p className="flex items-center gap-3 text-label">
          <ShieldCheck aria-hidden className="size-6 shrink-0 text-good" />
          {t.status}
        </p>
        {alertsOn ? (
          <p className="flex items-center gap-3 text-body">
            <BellRing aria-hidden className="size-6 shrink-0" />
            {t.alertsOn}
          </p>
        ) : (
          <div className="flex flex-col gap-2">
            <Button size="lg" icon={BellRing} onClick={onTurnOn}>
              {t.turnOn}
            </Button>
            <p className="text-caption text-fg-2">{t.turnOnHint}</p>
          </div>
        )}
      </section>

      <section className="flex flex-col gap-2 pt-4">
        <h2 className="text-title">{t.recent}</h2>
        {history.length ? (
          <ul className="-mx-6">
            {history.map((p) => (
              <ListRow
                key={p.id}
                title={t.outcome[p.outcome]}
                detail={`${p.payee} · ${time(p.at)}`}
                leading={<PastIcon outcome={p.outcome} />}
                trailing={<Amount value={p.amount} signed={false} />}
              />
            ))}
          </ul>
        ) : (
          <p className="text-body text-fg-2 text-pretty">{t.noneYet(PARENT.calledAs)}</p>
        )}
      </section>
    </>
  );
}

const time = (at: number) => new Date(at).toLocaleTimeString("en-PK", { hour: "numeric", minute: "2-digit" });

const OUTCOME: Record<Outcome, { Icon: LucideIcon; tone: string }> = {
  blocked: { Icon: ShieldCheck, tone: "text-good" },
  allowed: { Icon: Check, tone: "text-fg" },
  expired: { Icon: Clock, tone: "text-fg-2" },
};

function PastIcon({ outcome }: { outcome: Outcome }) {
  const { Icon, tone } = OUTCOME[outcome];
  return <Icon aria-hidden className={`size-6 ${tone}`} />;
}

function AlertView({ alert, tel, heading, onBlock, onAllow }: { alert: Alert; tel: string; heading: HeadingRef; onBlock: () => void; onAllow: () => void }) {
  const { intent, phase, failed } = alert;
  const reasons = guardianReasons(intent.risk.reasons);
  return (
    <>
      <motion.div role="alert" initial={{ opacity: 0, y: 24 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.4, ease: [0.23, 1, 0.32, 1] }}>
        <Card tone="alert" as="section" className="flex flex-col gap-3">
          <div className="flex items-center gap-4">
            <Face name={PARENT.fullName} photo={PARENT.photo} size="lg" />
            <div className="flex min-w-0 flex-col">
              <h2 ref={heading} tabIndex={-1} className="text-headline text-alert-ink outline-none">
                {t.alertTitle}
              </h2>
              <p className="text-body">{t.tryingToSend(PARENT.calledAs)}</p>
            </div>
          </div>
          <Amount value={intent.amount} size="hero" signed={false} />
          <ul className="flex flex-col gap-2 text-body [&_svg]:size-6 [&_svg]:shrink-0 [&_svg]:text-alert-ink">
            <li className="flex gap-3">
              {reasons.includes("newPayee") ? <UserPlus aria-hidden /> : <User aria-hidden />}
              <span>
                {(reasons.includes("newPayee") ? t.newPayee : t.toPayee)(intent.accountTitle)} <Tail digits={intent.accountTail} />
              </span>
            </li>
            {reasons.flatMap((key) => {
              if (key === "newPayee") return [];
              const Icon = REASON_ICON[key];
              return (
                <li key={key} className="flex gap-3">
                  <Icon aria-hidden />
                  {t.reasons[key]}
                </li>
              );
            })}
          </ul>
        </Card>
      </motion.div>
      <p role="status" className={`flex gap-2 text-caption ${failed ? "font-semibold text-stop" : "text-fg-2"}`}>
        {failed && <TriangleAlert aria-hidden className="size-5 shrink-0" />}
        {failed ? t.sendFailed : t.paused}
      </p>
      <Button size="lg" icon={Ban} onClick={onBlock} disabled={phase === "sending"}>
        {t.block}
      </Button>
      <Button variant="secondary" icon={Phone} href={tel}>
        {t.call(PARENT.calledAs)}
      </Button>
      <ThumbprintHold size="md" label={t.holdToAllow} onConfirm={onAllow} />
    </>
  );
}

function OutcomeView({ alert, outcome, heading, onBack }: { alert: Alert; outcome: Outcome; heading: HeadingRef; onBack: () => void }) {
  const { Icon, tone } = OUTCOME[outcome];
  return (
    <section className="flex flex-1 flex-col gap-6 pt-6">
      <Icon aria-hidden className={`size-16 ${tone}`} />
      <div className="flex flex-col gap-2">
        <h2 ref={heading} tabIndex={-1} className="text-headline outline-none">
          {t.outcomeTitle[outcome]}
        </h2>
        <p className="text-body text-pretty">{t.outcomeDetail[outcome](PARENT.calledAs)}</p>
      </div>
      <div className="flex flex-col gap-1 border-t-2 border-divider pt-5">
        <Amount value={alert.intent.amount} size="hero" signed={false} />
        <p className="text-body">
          {t.toPayee(alert.intent.accountTitle)} <Tail digits={alert.intent.accountTail} />
        </p>
      </div>
      <Button size="lg" onClick={onBack} className="mt-auto">
        {t.back}
      </Button>
    </section>
  );
}

/** "····9032": the digits in the money face (plain zero), the dots hidden from screen readers. */
function Tail({ digits }: { digits: string }) {
  return (
    <span className="whitespace-nowrap">
      <span aria-hidden>····</span>
      <span className="sr-only">{t.accountEnding} </span>
      <span className="font-digits tabular-nums">{digits}</span>
    </span>
  );
}
