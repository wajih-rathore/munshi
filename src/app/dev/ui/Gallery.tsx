"use client";
// Dev-only gallery: demo data is synthetic (docs/07 seed). Not user-facing, so labels here are inline.
import { useState, useSyncExternalStore, type ReactNode } from "react";
import { Ban, Phone, ShieldCheck, TriangleAlert, UserPlus } from "lucide-react";
import { EARCONS, playEarcon, type EarconName } from "@/verbi/audio/earcons";
import { HAPTICS, haptic, type HapticName } from "@/verbi/audio/haptics";
import { getSelfVoicing, setSelfVoicing, speak, subscribeSelfVoicing } from "@/verbi/audio/tts";
import {
  ACTIONS,
  Amount,
  BankMark,
  Button,
  Card,
  CashCounter,
  DENOMINATIONS,
  Face,
  IconLabel,
  ListRow,
  NoteChip,
  SpeakOnTouch,
  StatusStrip,
  Surface,
  ThumbprintGlyph,
  ThumbprintHold,
  VerbiMark,
  type ActionKey,
} from "@/ui";
import { DEMO_FACES } from "@/ui/faces";

function Section({ id, title, children }: { id: string; title: string; children: ReactNode }) {
  return (
    <section aria-labelledby={`${id}-h`} className="flex flex-col gap-5 px-6 py-8">
      <h2 id={`${id}-h`} className="text-title">
        {title}
      </h2>
      {children}
    </section>
  );
}

const Caption = ({ children }: { children: ReactNode }) => <span className="text-caption text-fg-2">{children}</span>;

export function Gallery() {
  const [log, setLog] = useState("Nothing yet");
  const selfVoicing = useSyncExternalStore(subscribeSelfVoicing, getSelfVoicing, () => true);
  const did = (what: string) => () => setLog(what);

  return (
    <main className="flex flex-col">
      {/* ── Bank (day) ───────────────────────────────────── */}
      <Surface kind="bank" className="mx-auto w-full max-w-[430px]">
        <div id="bank" className="flex flex-col divide-y divide-divider">
          <header className="flex flex-col gap-4 bg-cobalt px-6 pt-8 pb-10 text-white">
            <div className="flex items-center gap-3">
              <BankMark inverse size={28} />
              <span className="text-title">Sahulat Bank</span>
            </div>
            <h1 className="text-headline text-balance">Design foundations</h1>
            <p className="text-body text-pretty text-white/85">
              Shared components in every state. Bank, Verbi, guardian and console surfaces.
            </p>
          </header>

          <Section id="buttons" title="Buttons">
            <div className="grid grid-cols-2 gap-3">
              <Button onClick={did("Primary")}>Send money</Button>
              <Button variant="secondary" onClick={did("Secondary")}>
                See all
              </Button>
              <Button variant="quiet" onClick={did("Quiet")}>
                Say again
              </Button>
              <Button disabled>Done</Button>
            </div>
            <Button size="lg" icon={ACTIONS.talk.icon} onClick={did("Large")} speakOnTouch earcon="listenStart">
              Talk to your bank
            </Button>
            <Caption>Last pressed: {log}</Caption>
          </Section>

          <Section id="actions" title="Actions: icon, colour, sound">
            <ul className="grid grid-cols-4 gap-2">
              {(["send", "bill", "scan", "balance"] as ActionKey[]).map((a) => (
                <li key={a} className="flex items-start justify-center">
                  <SpeakOnTouch label={ACTIONS[a].label} earcon={ACTIONS[a].earcon} onActivate={did(ACTIONS[a].label)} className="p-1">
                    <IconLabel action={a} />
                  </SpeakOnTouch>
                </li>
              ))}
            </ul>
            <ul className="grid grid-cols-4 gap-2">
              {(["recent", "check", "freeze", "help"] as ActionKey[]).map((a) => (
                <li key={a} className="flex justify-center">
                  <IconLabel action={a} />
                </li>
              ))}
            </ul>
            <Caption>Touch once to hear, tap again or hold to act.</Caption>
          </Section>

          <Section id="people" title="People">
            <ul className="flex gap-4">
              {[
                { name: "Ali Khan", photo: DEMO_FACES.aliKhan },
                { name: "Ali Raza", photo: DEMO_FACES.aliRaza },
                { name: "Bilal", photo: DEMO_FACES.bilalTraders },
                { name: "Hamza Akhtar", photo: DEMO_FACES.hamza },
                { name: "Grocery store", photo: DEMO_FACES.groceryStore },
              ].map((p) => (
                <li key={p.name} className="flex w-14 flex-col items-center gap-2">
                  <Face name={p.name} photo={p.photo} />
                  <span className="text-caption font-semibold">{p.name.split(" ")[0]}</span>
                </li>
              ))}
            </ul>
            <div className="flex items-end gap-4">
              <Face name="Nasreen Akhtar" size="sm" />
              <Face name="Nasreen Akhtar" size="md" />
              <Face name="Nasreen Akhtar" size="lg" />
              <Face name="Nasreen Akhtar" size="xl" />
            </div>
          </Section>

          <div className="flex flex-col gap-5 py-8">
            <h2 className="px-6 text-title">Rows and amounts</h2>
            <Card className="mx-6 flex flex-col gap-1">
              <Caption>Available balance</Caption>
              <Amount value={84350} size="hero" signed={false} />
            </Card>
            <ul className="divide-y divide-divider bg-raised">
              <ListRow
                title="Ali Khan"
                detail="12 Nov · Sent"
                leading={<Face name="Ali Khan" photo={DEMO_FACES.aliKhan} size="sm" decorative />}
                trailing={<Amount value={-2000} />}
                onClick={did("Row: Ali Khan")}
              />
              <ListRow
                title="Salary"
                detail="1 Nov · Received"
                leading={<Face name="Sahulat Payroll" size="sm" decorative />}
                trailing={<Amount value={60000} />}
                onClick={did("Row: Salary")}
              />
              <ListRow
                title="LESCO electricity"
                detail="28 Oct · Bill paid"
                leading={<Face name="LESCO" photo={DEMO_FACES.lesco} size="sm" decorative />}
                trailing={<Amount value={-4215} />}
              />
            </ul>
          </div>

          <Section id="notes" title="Rupee notes">
            <div className="flex flex-wrap gap-3">
              {DENOMINATIONS.map((n) => (
                <NoteChip key={n} value={n} />
              ))}
            </div>
            <div className="flex items-end gap-4 pt-2">
              <NoteChip value={1000} size="sm" />
              <NoteChip value={1000} size="md" count={2} />
              <NoteChip value={5000} size="lg" />
            </div>
          </Section>

          <Section id="cash-bank" title="Count it like cash">
            <CashCounter initial={[5000, 5000, 1000]} onDone={(n) => setLog(`Counted ${n}`)} />
          </Section>
        </div>
      </Surface>

      {/* ── Verbi (night) ────────────────────────────────── */}
      <Surface kind="verbi" className="mx-auto w-full max-w-[430px]">
        <div id="verbi" className="flex flex-col">
          <StatusStrip privacy="private" audio="earphones" guardian={{ name: "Hamza", photo: DEMO_FACES.hamza }} />
          <Section id="v-menu" title="Menu: three at a time">
            <ul className="flex flex-col gap-3">
              {(["balance", "recent", "send"] as ActionKey[]).map((a) => (
                <li key={a}>
                  <SpeakOnTouch
                    label={ACTIONS[a].label}
                    earcon={ACTIONS[a].earcon}
                    onActivate={did(ACTIONS[a].label)}
                    className="w-full p-5"
                  >
                    <IconLabel action={a} layout="row" size="lg" />
                  </SpeakOnTouch>
                </li>
              ))}
            </ul>
            <ul className="flex flex-col gap-3">
              {(["bill", "scan", "check"] as ActionKey[]).map((a) => (
                <li key={a} className="px-5 py-2">
                  <IconLabel action={a} layout="row" size="lg" />
                </li>
              ))}
            </ul>
          </Section>

          <Section id="v-buttons" title="Buttons">
            <Button onClick={did("Verbi primary")} speakOnTouch>
              Done
            </Button>
            <div className="grid grid-cols-2 gap-3">
              <Button variant="secondary" onClick={did("Verbi secondary")} speakOnTouch>
                Cancel
              </Button>
              <Button disabled speakOnTouch>
                Pay
              </Button>
            </div>
            <Button variant="quiet" onClick={did("Verbi quiet")} speakOnTouch className="self-start">
              Say again
            </Button>
          </Section>

          <Section id="v-thumb" title="Thumbprint">
            <ul className="grid grid-cols-3 gap-x-3 gap-y-6">
              {[
                { p: 0, label: "Listen first", dashed: true },
                { p: 0, label: "Ready", ready: true },
                { p: 0.55, label: "Holding" },
                { p: 1, label: "Signed" },
                { p: 1, label: "Done", tone: "good" as const },
                { p: 1, label: "Not sent", tone: "stop" as const },
              ].map((s) => (
                <li key={s.label} className="flex flex-col items-center gap-2">
                  <ThumbprintGlyph size="md" progress={s.p} dashed={s.dashed} ready={s.ready} tone={s.tone} />
                  <span className="text-v-sm text-fg-2">{s.label}</span>
                </li>
              ))}
            </ul>
          </Section>

          <div id="v-hold" className="flex flex-col gap-4 border-t-2 border-divider py-8">
            <h2 className="px-6 text-title">Hold to confirm (live)</h2>
            <div className="flex flex-col items-center gap-2">
              <Face name="Ali Khan" photo={DEMO_FACES.aliKhan} size="xl" decorative />
              <p className="text-v-lg text-balance text-center">Confirm payment?</p>
            </div>
            <ThumbprintHold className="h-[26rem]" onConfirm={did("Thumbprint confirmed")} onCancel={did("Thumbprint cancelled")} />
          </div>

          <Section id="v-status" title="Status strip">
            <div className="-mx-6 flex flex-col gap-6">
              <StatusStrip privacy="quiet" audio="speaker" />
              <StatusStrip privacy="open" audio="vibration" frozen />
            </div>
          </Section>

          <Section id="v-cash" title="Count it like cash (Verbi)">
            <CashCounter onDone={(n) => setLog(`Counted ${n}`)} />
          </Section>

          <Section id="v-private" title="Private mode: spoken, not shown">
            <CashCounter hideTotal initial={[1000]} onDone={(n) => setLog(`Counted ${n}`)} />
          </Section>

          <Section id="v-note" title="Note found">
            <div className="flex items-center gap-5">
              <NoteChip value={5000} size="lg" />
              <span className="text-v-md">Note found</span>
            </div>
          </Section>
        </div>
      </Surface>

      {/* ── Guardian ─────────────────────────────────────── */}
      <Surface kind="guardian" className="mx-auto w-full max-w-[430px]">
        <div id="guardian" className="flex flex-col gap-5 px-6 py-8">
          <div className="flex items-center gap-3 text-title">
            <BankMark />
            <span className="flex-1">Family Guard · Ammi</span>
            <span className="flex items-center gap-2 text-caption">
              <span aria-hidden className="size-2.5 rounded-full bg-credit" />
              Live
            </span>
          </div>
          <Card tone="alert" as="section" className="flex flex-col gap-4">
            <div className="flex items-center gap-4">
              <Face name="Nasreen Akhtar" photo={DEMO_FACES.nasreen} size="lg" />
              <h2 className="text-headline text-alert-ink">Unusual transfer</h2>
            </div>
            <p className="text-body">Ammi is trying to send</p>
            <Amount value={50000} size="hero" signed={false} className="-mt-3" />
            <p className="text-body text-pretty">to a new payee, right after a phone call.</p>
            <ul className="flex flex-col gap-3 text-body [&_svg]:size-6 [&_svg]:shrink-0 [&_svg]:text-alert-ink">
              <li className="flex gap-3">
                <UserPlus aria-hidden /> New payee: BILAL AHMED ····9032
              </li>
              <li className="flex gap-3">
                <Phone aria-hidden /> On a call when she started
              </li>
              <li className="flex gap-3">
                <TriangleAlert aria-hidden /> Scam phrases heard
              </li>
            </ul>
          </Card>
          <p className="text-caption text-ink-2">Her transfer is paused until you decide or she cancels.</p>
          <Button size="lg" icon={Ban} onClick={did("Blocked")}>
            Block transfer
          </Button>
          <Button variant="secondary" icon={Phone} href="tel:+920000000000">
            Call Ammi
          </Button>
          <ThumbprintHold size="md" label="Hold to allow" onConfirm={did("Allowed")} />
          <p className="flex items-center gap-3 text-body text-credit">
            <ShieldCheck aria-hidden className="size-6" /> Blocked. Ammi has been told.
          </p>
        </div>
      </Surface>

      {/* ── Console (projector) ──────────────────────────── */}
      <Surface kind="console" className="w-full">
        <div id="console" className="mx-auto flex max-w-[1440px] flex-col gap-8 px-8 py-10">
          <div className="flex flex-wrap items-center gap-6 border-b-2 border-stage-rule pb-6">
            <VerbiMark size={48} />
            <h2 className="text-stage-title">Verbi live demo</h2>
            <span className="rounded-stage bg-tally px-3 py-1 text-stage-label text-white">LIVE</span>
            <span className="rounded-stage border-2 border-stage-text-2 px-3 py-1 text-stage-label text-stage-text-2">WAITING</span>
            <span className="ml-auto text-stage-punch">Attacks blocked 3 of 3</span>
          </div>
          <div className="grid gap-8 lg:grid-cols-[1fr_1fr]">
            <div className="flex flex-col gap-4 rounded-stage border-2 border-stage-rule p-6">
              <h3 className="text-stage-title">What she hears</h3>
              <p className="rounded-stage bg-stage p-4 text-stage-caption">
                <span className="text-signal">Ammi </span>pay my electricity bill
                <br />
                <span className="font-bold">Verbi </span>LESCO, 4215 rupees. Pay it?
              </p>
              <p className="text-stage-label text-stage-text-2">Demo-only mirror. Never sent to the bank.</p>
            </div>
            <div className="flex flex-col gap-4 rounded-stage border-2 border-stage-rule p-6">
              <h3 className="text-stage-title">What the bank received</h3>
              <dl className="grid grid-cols-[auto_1fr] gap-x-8 gap-y-2 font-mono text-stage-body">
                {[
                  ["intent", "pay_bill"],
                  ["payee_id", "lesco"],
                  ["amount", "4215.00 PKR"],
                  ["nonce", "present"],
                  ["signature", "valid"],
                ].map(([k, v]) => (
                  <div key={k} className="contents">
                    <dt className="text-stage-text-2">{k}</dt>
                    <dd>{v}</dd>
                  </div>
                ))}
              </dl>
              <p className="flex items-center gap-3 text-stage-punch">
                <ShieldCheck aria-hidden className="size-9 text-blocked" /> Audio received: none
              </p>
            </div>
          </div>
          <ul className="grid gap-4 sm:grid-cols-3">
            {[
              { name: "Cloned voice", result: "Blocked", why: "Voice can't approve money", ok: true },
              { name: "Tamper amount", result: "Blocked", why: "Signature check failed", ok: true },
              { name: "Replay approval", result: "Passed", why: "Shown for the colour only", ok: false },
            ].map((r) => (
              <li key={r.name} className="flex flex-col gap-2">
                <Button variant="secondary" onClick={did(r.name)}>
                  {r.name}
                </Button>
                <span className={`text-stage-punch ${r.ok ? "text-blocked" : "text-passed"}`}>{r.result}</span>
                <span className="text-stage-label text-stage-text-2">{r.why}</span>
              </li>
            ))}
          </ul>
        </div>
      </Surface>

      {/* ── Sound lab (for tuning on the phone) ──────────── */}
      <Surface kind="bank" className="mx-auto w-full max-w-[430px]">
        <Section id="sound" title="Sound and vibration lab">
          <Button variant="secondary" onClick={() => setSelfVoicing(!selfVoicing)}>
            {selfVoicing ? "Self-voicing on (tap: I use TalkBack)" : "Self-voicing off (TalkBack mode)"}
          </Button>
          <Button variant="secondary" onClick={() => void speak("Plus 1000. 11000 rupees.", { interrupt: true })}>
            Speak a sample
          </Button>
          <div className="grid grid-cols-2 gap-2">
            {(Object.keys(EARCONS) as EarconName[]).map((name) => (
              <Button key={name} variant="quiet" onClick={() => playEarcon(name)} className="justify-start">
                {name}
              </Button>
            ))}
          </div>
          <div className="grid grid-cols-2 gap-2">
            {(Object.keys(HAPTICS) as HapticName[]).map((name) => (
              <Button key={name} variant="quiet" onClick={() => setLog(haptic(name) ? `Vibrated ${name}` : "No vibration here")} className="justify-start">
                {`Vibrate ${name}`}
              </Button>
            ))}
          </div>
        </Section>
      </Surface>
    </main>
  );
}
