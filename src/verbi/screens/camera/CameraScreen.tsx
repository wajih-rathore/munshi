"use client";
// B4 Camera (docs/DESIGN.md §5): Bill / Note / QR on the near-black surface. The engine in verbi/camera does the
// seeing; this screen shows state (never names or amounts), speaks prompts and results, and hands the result over.
import { Banknote, Flashlight, FlashlightOff, QrCode, ReceiptText, Repeat, RotateCcw, TriangleAlert, X, type LucideIcon } from "lucide-react";
import { type KeyboardEvent, useEffect, useEffectEvent, useId, useRef, useState } from "react";
import type { BillInfo, Denomination } from "@/lib/contracts";
import { camera as t, langProps } from "@/lib/i18n/live";
import { parseEmvQr } from "@/lib/qr/emv";
import { ACTIONS, Button, Face, NoteChip, Surface, announceLabel, useSpeakOnTouch } from "@/ui";
import { TILE } from "@/ui/actions";
import { startCameraTone } from "@/verbi/audio/camera-tone";
import { type EarconName, playEarcon } from "@/verbi/audio/earcons";
import { haptic } from "@/verbi/audio/haptics";
import { cancelSpeech, speak } from "@/verbi/audio/tts";
import { captureDocument, openCamera, stopCamera, torchControl } from "@/verbi/camera/capture";
import { alignment, createQrSteadyWatch, type GuidanceState, type Quad, smoothAlignment, startGuidance } from "@/verbi/camera/guidance";
import { ocrBill, releaseOcr } from "@/verbi/camera/ocr";
import { cameraPermissionState, deniedKind } from "@/verbi/camera/permission";
import { scanQr } from "@/verbi/camera/qr";
import { readBillWithVision, readNote } from "@/verbi/camera/vision";
import type { CameraResult, ScanMode } from "@/verbi/dialogue/types";
import { billReadBack, noteReadBack, qrReadBack } from "./readback";

const MODES = ["bill", "note", "qr"] as const;
const MODE_ID: Record<ScanMode, { icon: LucideIcon; earcon: EarconName }> = {
  bill: { icon: ReceiptText, earcon: "bill" },
  note: { icon: Banknote, earcon: "scan" },
  qr: { icon: QrCode, earcon: "scan" },
};

// Paying a bill or a QR code wears that action's identity (docs/DESIGN.md §2.3).
const PAY = {
  bill: { icon: ACTIONS.bill.icon, earcon: ACTIONS.bill.earcon },
  qr: { icon: ACTIONS.send.icon, earcon: ACTIONS.send.earcon },
} as const;

type Failure = keyof typeof t.failed;
type Phase =
  | { kind: "opening" }
  | { kind: "aiming"; guidance?: GuidanceState; quad?: Quad | null; aligned?: boolean }
  | { kind: "reading" }
  | { kind: "closer" }
  | { kind: "done"; result: CameraResult; said: string }
  | { kind: "failed"; why: Failure; said: string };
/** One scan attempt; async work from an old attempt checks `live` before touching the screen. stop() ends guidance and the tone. */
type Run = { live: boolean; stop: () => void; abort: AbortController };

export function CameraScreen({
  mode: initialMode,
  tone,
  onResult,
  onCancel,
}: {
  mode: ScanMode;
  /** The camera tone guides bill and QR framing (Settings; off in Quiet mode). */
  tone: boolean;
  onResult: (result: CameraResult) => void;
  onCancel: () => void;
}) {
  const video = useRef<HTMLVideoElement>(null);
  const heading = useRef<HTMLHeadingElement>(null);
  const run = useRef<Run | null>(null);
  const opening = useRef<Promise<MediaStream> | null>(null); // one getUserMedia, shared by overlapping runs
  const mounted = useRef(false);
  const handed = useRef(false);
  const [mode, setMode] = useState(initialMode);
  const [attempt, setAttempt] = useState(0); // bump to scan again
  const [phase, setPhase] = useState<Phase>({ kind: "opening" });
  const [torch, setTorch] = useState<{ set: (on: boolean) => Promise<void>; on: boolean } | null>(null);
  const [aspect, setAspect] = useState(3 / 4);
  const titleId = useId();

  /** Bills and QR codes wait for "Pay" before they are handed over; a note is just information. */
  function finish(r: Run, result: CameraResult, readBack: string) {
    if (!r.live) return;
    const said = result.mode === "note" ? readBack : `${readBack} ${t.payHint[result.mode]}`;
    setPhase({ kind: "done", result, said });
    haptic("success");
    announceLabel(said, "success");
    if (result.mode === "note") onResult(result);
  }

  function pay(result: CameraResult) {
    if (handed.current) return; // one hand-over per read, however often Pay is pressed
    handed.current = true;
    onResult(result);
  }

  function fail(r: Run, why: Failure) {
    if (!r.live) return;
    r.stop();
    setPhase({ kind: "failed", why, said: t.failed[why] });
    haptic("failure");
    announceLabel(t.failed[why], "failure");
  }

  /** Capture is a freeze, never a flash: pause the frame, dim it, chime, say "Reading". */
  function freeze(r: Run) {
    r.stop();
    video.current?.pause();
    setPhase({ kind: "reading" });
    announceLabel(t.reading, "understood");
  }

  async function readBill(r: Run, quad: Quad) {
    const v = video.current!;
    freeze(r);
    try {
      const page = await captureDocument(v, quad);
      const ocr = await ocrBill(page.canvas).catch(() => null); // OCR not loading is a reason to look closer, not to stop
      if (!r.live) return;
      let bill = ocr && !ocr.needsVision ? (ocr.bill as BillInfo) : null;
      if (!bill) {
        setPhase({ kind: "closer" });
        void speak(`${t.closer}.`, { interrupt: true });
        bill = await readBillWithVision(page.base64);
      }
      finish(r, { mode: "bill", bill }, billReadBack(bill));
    } catch {
      fail(r, "bill");
    }
  }

  async function readNoteNow() {
    const r = run.current!;
    freeze(r);
    try {
      const note = await readNote(video.current!);
      finish(r, { mode: "note", note }, noteReadBack(note));
    } catch {
      fail(r, "note");
    }
  }

  const start = useEffectEvent(async (r: Run, intro: boolean) => {
    const v = video.current!;
    if (intro) void speak(tone && mode !== "note" ? `${t.intro[mode]} ${t.toneHint}` : t.intro[mode], { interrupt: true });
    try {
      if (!v.srcObject) {
        const p = (opening.current ??= openCamera(v));
        try {
          await p;
        } finally {
          if (opening.current === p) opening.current = null;
        }
        const set = torchControl(v);
        setTorch((cur) => cur ?? (set && { set, on: false }));
        setAspect(v.videoWidth / v.videoHeight);
      }
      await v.play(); // resumes a frozen frame on "scan again"
    } catch (e) {
      const denied = e instanceof DOMException && (e.name === "NotAllowedError" || e.name === "SecurityError");
      return fail(r, denied ? deniedKind(await cameraPermissionState()) : "camera");
    }
    if (!r.live) return;
    setPhase({ kind: "aiming" });
    if (mode === "note") return;
    // Bill: guidance captures, speaks and drives the tone. QR: scanQr reads the code; guidance only drives the tone.
    const beep = tone ? startCameraTone() : null;
    let aligned = false, said = false;
    const smooth = smoothAlignment(), qrStuck = createQrSteadyWatch();
    const guided = mode === "bill" || beep ? startGuidance(v, (u) => {
      if (!r.live) return;
      const score = smooth(alignment(u.quad, u.sharpness));
      // QR: a steady tone that never decodes is following the card, not the code. Back to pulses, and say so once.
      const stuck = mode === "qr" && qrStuck(score, performance.now());
      if (stuck && !said) {
        said = true;
        void speak(t.qrCloser, { interrupt: true });
      }
      beep?.set(stuck ? Math.min(score, 0.9) : score);
      if (mode !== "bill") return;
      if (u.state === "captured" && u.quad) return void readBill(r, u.quad);
      setPhase({ kind: "aiming", guidance: u.state, quad: u.quad, aligned: u.aligned });
      if (u.aligned && !aligned) haptic("tick"); // feel the moment the page lines up
      aligned = u.aligned;
      if (u.prompt) void speak(t.guidance[u.prompt], { interrupt: true });
    }, { tone: !!beep, capture: mode === "bill" }) : null;
    // stop() can come before guidance has loaded; it then stops guidance as soon as it arrives.
    r.stop = () => {
      beep?.stop();
      void guided?.then((stop) => stop(), () => undefined);
    };
    if (mode === "bill") {
      try {
        await guided;
      } catch {
        fail(r, "offline"); // opencv.js did not load
      }
    } else {
      void guided?.catch(() => beep?.stop()); // no page finder: the QR still scans, without the tone
      try {
        const qr = parseEmvQr(await scanQr(v, r.abort.signal));
        freeze(r);
        if (qr.valid) finish(r, { mode: "qr", qr }, qrReadBack(qr));
        else fail(r, "qr");
      } catch {
        fail(r, "offline"); // aborted runs are already dead; otherwise jsQR did not load
      }
    }
  });

  useEffect(() => {
    const r: Run = { live: true, stop: () => {}, abort: new AbortController() };
    run.current = r;
    handed.current = false;
    void start(r, attempt === 0);
    return () => {
      r.live = false;
      r.stop();
      r.abort.abort();
    };
  }, [mode, attempt]);

  useEffect(() => {
    const v = video.current;
    mounted.current = true;
    heading.current?.focus();
    return () => {
      mounted.current = false;
      // A camera still opening when we leave must be stopped when it arrives, or its light stays on.
      const stopIfGone = () => !mounted.current && v && stopCamera(v);
      stopIfGone();
      void opening.current?.then(stopIfGone, () => undefined);
      void releaseOcr();
    };
  }, []);

  function select(m: ScanMode) {
    if (m === mode) return;
    setMode(m);
    setAttempt(0);
    setPhase({ kind: "aiming" });
  }

  function again() {
    setAttempt((a) => a + 1);
    setPhase({ kind: "aiming" });
  }

  function cancel() {
    cancelSpeech();
    playEarcon("cancelled");
    haptic("cancelled");
    onCancel();
  }

  const frozen = phase.kind !== "opening" && phase.kind !== "aiming";
  const words =
    phase.kind === "opening" ? t.opening
    : phase.kind === "aiming" ? (mode === "bill" ? t.guidance[phase.guidance ?? "searching"] : t.aim[mode])
    : phase.kind === "reading" ? t.reading
    : phase.kind === "closer" ? t.closer
    : phase.kind === "done" ? t.done[phase.result.mode]
    : phase.said;

  return (
    <Surface kind="verbi" safe {...langProps()} className="flex min-h-[calc(100dvh-var(--dev-bar,0px))] flex-col">
      <main
        aria-labelledby={titleId}
        onKeyDown={(e) => e.key === "Escape" && cancel()}
        className="flex flex-1 flex-col gap-5 px-6 pt-4 pb-6"
      >
        <h1 id={titleId} ref={heading} tabIndex={-1} className="sr-only">
          {t.title}
        </h1>
        {!frozen && <ModeSwitch mode={mode} onSelect={select} />}

        <div className="relative min-h-72 flex-1 overflow-hidden rounded-slab bg-raised">
          <video
            ref={video}
            muted
            playsInline
            aria-hidden
            // Frozen and dimmed to 40% while reading (no flash), then further back so the result mark stands alone.
            className={`absolute inset-0 size-full object-cover transition-opacity duration-(--dur-state) ease-out ${phase.kind === "done" || phase.kind === "failed" ? "opacity-15" : frozen ? "opacity-40" : ""}`}
          />
          {!frozen && <TargetFrame mode={mode} />}
          {phase.kind === "aiming" && phase.quad && <QuadOutline quad={phase.quad} aligned={!!phase.aligned} aspect={aspect} />}
          <Mark phase={phase} />
          {torch && !frozen && (
            <TorchButton
              on={torch.on}
              onToggle={() => {
                const on = !torch.on;
                void torch.set(on).then(() => setTorch({ ...torch, on }), () => undefined);
              }}
            />
          )}
        </div>

        <p className={`min-h-[2lh] font-semibold text-balance ${frozen && phase.kind !== "failed" ? "text-v-md" : "text-v-sm"}`}>{words}</p>

        {/* One control per row: at 28 px no two labels fit side by side on a 390 px phone. */}
        <div className="flex flex-col gap-3">
          {phase.kind === "aiming" && mode === "note" && (
            <Button size="lg" speakOnTouch earcon="scan" icon={Banknote} onClick={() => void readNoteNow()}>
              {t.buttons.readNote}
            </Button>
          )}
          {phase.kind === "done" && phase.result.mode !== "note" && (
            <Button
              size="lg"
              speakOnTouch
              earcon={PAY[phase.result.mode].earcon}
              icon={PAY[phase.result.mode].icon}
              onClick={() => pay(phase.result)}
            >
              {t.buttons.pay[phase.result.mode]}
            </Button>
          )}
          {phase.kind === "done" && phase.result.mode === "note" && (
            <Button size="lg" speakOnTouch earcon="scan" icon={Banknote} onClick={again}>
              {t.buttons.noteAgain}
            </Button>
          )}
          {phase.kind === "failed" && (
            <Button size="lg" speakOnTouch icon={RotateCcw} onClick={again}>
              {t.buttons.tryAgain}
            </Button>
          )}
          {(phase.kind === "done" || phase.kind === "failed") && (
            <Button variant="secondary" speakOnTouch icon={Repeat} onClick={() => void speak(phase.said, { interrupt: true })}>
              {t.buttons.sayAgain}
            </Button>
          )}
          {phase.kind === "done" && phase.result.mode !== "note" && (
            <Button variant="secondary" speakOnTouch earcon={MODE_ID[mode].earcon} icon={MODE_ID[mode].icon} onClick={again}>
              {t.buttons.again}
            </Button>
          )}
          <Button variant="secondary" speakOnTouch icon={X} onClick={cancel}>
            {t.buttons.cancel}
          </Button>
        </div>
      </main>
    </Surface>
  );
}

/** Bill / Note / QR as a radio group: touch to hear, second tap or hold to switch; arrow keys move the choice. */
function ModeSwitch({ mode, onSelect }: { mode: ScanMode; onSelect: (m: ScanMode) => void }) {
  function arrows(e: KeyboardEvent<HTMLDivElement>) {
    const step = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[e.key];
    if (!step) return;
    e.preventDefault();
    const next = MODES[(MODES.indexOf(mode) + step + MODES.length) % MODES.length];
    onSelect(next);
    e.currentTarget.querySelector<HTMLElement>(`[data-mode="${next}"]`)?.focus();
  }
  return (
    <div role="radiogroup" aria-label={t.modeGroup} onKeyDown={arrows} className="grid grid-cols-3 gap-1 rounded-slab border-2 border-line p-1">
      {MODES.map((m) => (
        <ModeOption key={m} mode={m} checked={m === mode} onSelect={onSelect} />
      ))}
    </div>
  );
}

function ModeOption({ mode, checked, onSelect }: { mode: ScanMode; checked: boolean; onSelect: (m: ScanMode) => void }) {
  const { icon: Icon, earcon } = MODE_ID[mode];
  const { primed, handlers } = useSpeakOnTouch({ label: t.modes[mode], earcon, onActivate: () => onSelect(mode) });
  return (
    <button
      type="button"
      role="radio"
      aria-checked={checked}
      tabIndex={checked ? 0 : -1}
      data-mode={mode}
      data-primed={primed || undefined}
      className="flex min-h-touch items-center justify-center gap-2 rounded-tile text-v-sm font-semibold transition-[background-color,color,transform] duration-(--dur-press) ease-out select-none aria-checked:bg-fg aria-checked:text-canvas motion-safe:active:scale-[0.98] data-primed:outline-(length:--ring) data-primed:outline-offset-(--ring) data-primed:outline-focus data-primed:outline-solid"
      {...handlers}
    >
      <Icon aria-hidden className="size-7 shrink-0" strokeWidth={2.5} />
      {t.modes[mode]}
    </button>
  );
}

function TorchButton({ on, onToggle }: { on: boolean; onToggle: () => void }) {
  const { primed, handlers } = useSpeakOnTouch({ label: t.buttons.light, onActivate: onToggle });
  const Icon = on ? Flashlight : FlashlightOff;
  return (
    <button
      type="button"
      aria-pressed={on}
      data-primed={primed || undefined}
      className="absolute right-3 bottom-3 inline-flex min-h-touch items-center justify-center gap-2 rounded-(--control-radius) border-2 border-fg bg-canvas px-4 text-v-sm font-semibold transition-[background-color,transform] duration-(--dur-press) ease-out aria-pressed:bg-fg aria-pressed:text-canvas motion-safe:active:scale-[0.98] data-primed:outline-(length:--ring) data-primed:outline-offset-(--ring) data-primed:outline-focus data-primed:outline-solid"
      {...handlers}
    >
      <Icon aria-hidden className="size-[1.2em] shrink-0" strokeWidth={2.5} />
      {t.buttons.light}
    </button>
  );
}

/** Where to hold the thing: dashed bill (portrait A4) and note (2:1) outlines, L-brackets for a QR code. */
function TargetFrame({ mode }: { mode: ScanMode }) {
  const centre = "pointer-events-none absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2";
  if (mode === "qr") {
    return (
      <svg aria-hidden viewBox="0 0 100 100" className={`${centre} aspect-square w-[64%] overflow-visible stroke-fg`} fill="none">
        {["M0 22V0H22", "M78 0H100V22", "M100 78V100H78", "M22 100H0V78"].map((d) => (
          <path key={d} d={d} strokeWidth={4} vectorEffect="non-scaling-stroke" strokeLinecap="round" strokeLinejoin="round" />
        ))}
      </svg>
    );
  }
  const shape = mode === "bill" ? "w-[78%] aspect-[1/1.414]" : "w-[86%] aspect-[2/1]";
  return <div aria-hidden className={`${centre} ${shape} rounded-control border-4 border-dashed border-fg`} />;
}

/** The page the engine found, drawn over the video (slice = the video's object-fit: cover); green once aligned. */
function QuadOutline({ quad, aligned, aspect }: { quad: Quad; aligned: boolean; aspect: number }) {
  const [w, h] = [1000 * aspect, 1000];
  const points = [quad.tl, quad.tr, quad.br, quad.bl].map((p) => `${p.x * w},${p.y * h}`).join(" ");
  return (
    <svg aria-hidden viewBox={`0 0 ${w} ${h}`} preserveAspectRatio="xMidYMid slice" className="pointer-events-none absolute inset-0 size-full">
      <polygon
        points={points}
        fill="none"
        strokeWidth={6}
        strokeLinejoin="round"
        vectorEffect="non-scaling-stroke"
        className={`transition-[stroke] duration-(--dur-state) ease-out ${aligned ? "stroke-good" : "stroke-fg"}`}
      />
    </svg>
  );
}

/** What was found, without words: the bill tile, the note, the payee's face, or a warning. */
function Mark({ phase }: { phase: Phase }) {
  const box = "pointer-events-none absolute inset-0 grid place-items-center";
  if (phase.kind === "failed") {
    return (
      <div className={box}>
        <span className="grid size-28 place-items-center rounded-tile bg-canvas text-warn">
          <TriangleAlert aria-hidden className="size-16" strokeWidth={2.5} />
        </span>
      </div>
    );
  }
  if (phase.kind !== "done") return null;
  const r = phase.result;
  return (
    <div className={box}>
      {r.mode === "bill" && (
        <span className={`grid size-28 place-items-center rounded-tile text-tile-ink ${TILE.bill}`}>
          <ReceiptText aria-hidden className="size-16" strokeWidth={2.5} />
        </span>
      )}
      {r.mode === "note" && (
        <span className="scale-150">
          <NoteChip value={r.note as Denomination} size="lg" />
        </span>
      )}
      {r.mode === "qr" &&
        (r.qr.payeeName ? (
          <Face name={r.qr.payeeName} size="xl" decorative />
        ) : (
          <span className={`grid size-28 place-items-center rounded-tile text-tile-ink ${TILE.scan}`}>
            <QrCode aria-hidden className="size-16" strokeWidth={2.5} />
          </span>
        ))}
    </div>
  );
}
