"use client";
// /dev/ear: can Chrome on Android play private speech through the earpiece only? A plain test tool for teammates.
// Chrome cannot pick the output device, but stereo phones drive the earpiece as one channel, so we pan to that channel.
import { type TouchEvent as ReactTouchEvent, useEffect, useRef, useState } from "react";
import { NO_SENSORS, type Reading, type Side, channelVerdict, isAtEar, withReading } from "./verdict";

// "Your balance is 25,000 rupees": Meta MMS TTS output, CC-BY-NC, fine for this dev test page only.
const CLIP_URL = "/dev/ear/balance-en.wav";
const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));
const message = (e: unknown) => (e instanceof Error ? e.message : String(e));
const pan = (side: Side) => (side === "left" ? -1 : 1);
const db = (n: number) => `${n.toFixed(1)} dB`;
const yesNo = (b: boolean | null) => (b === null ? "not answered" : b ? "yes" : "no");

type Audio = { ctx: AudioContext; clip: AudioBuffer; clipGain: GainNode };
type ChannelTest = { left: number; right: number; silence: number; maxChannels: number; orientation: string; outputLatency: number };

/** Loudest third of ~20 ms mic frames over `ms`, in dBFS: a 400 ms tone in an 800 ms window survives up to ~500 ms output latency. */
async function level(an: AnalyserNode, ms: number) {
  const buf = new Float32Array(an.fftSize);
  const powers: number[] = [];
  const end = performance.now() + ms;
  while (performance.now() < end) {
    an.getFloatTimeDomainData(buf);
    powers.push(buf.reduce((s, v) => s + v * v, 0) / buf.length);
    await sleep(20);
  }
  const top = powers.sort((a, b) => b - a).slice(0, Math.max(1, Math.floor(powers.length / 3)));
  return 10 * Math.log10(top.reduce((s, p) => s + p, 0) / top.length + 1e-12);
}

function tone(ctx: AudioContext, side: Side, ms: number) {
  const osc = new OscillatorNode(ctx, { frequency: 1000 });
  const gain = new GainNode(ctx, { gain: 0 });
  const t = ctx.currentTime;
  gain.gain.setTargetAtTime(0.5, t, 0.005); // soft edges, no clicks
  gain.gain.setTargetAtTime(0, t + ms / 1000, 0.005);
  osc.connect(gain).connect(new StereoPannerNode(ctx, { pan: pan(side) })).connect(ctx.destination);
  osc.start(t);
  osc.stop(t + ms / 1000 + 0.05);
}

function playClip(a: Audio, side: Side, loop: boolean) {
  const src = new AudioBufferSourceNode(a.ctx, { buffer: a.clip, loop });
  src.connect(new StereoPannerNode(a.ctx, { pan: pan(side) })).connect(a.clipGain);
  src.start();
  return () => src.stop();
}

function readTouches(e: TouchEvent): Partial<Reading> {
  const t = Array.from(e.touches);
  return {
    touches: t.length,
    radiusX: Math.max(0, ...t.map((x) => x.radiusX)),
    radiusY: Math.max(0, ...t.map((x) => x.radiusY)),
    force: Math.max(0, ...t.map((x) => x.force)),
  };
}

const btn = "min-h-16 rounded-xl px-4 text-lg font-bold disabled:opacity-40";
const primary = `${btn} bg-cobalt text-white active:bg-cobalt-deep`;
const toggle = (on: boolean) => `${btn} border-2 ${on ? "border-cobalt bg-cobalt text-white" : "border-ink bg-white text-ink"}`;

export function EarTest() {
  const audio = useRef<Audio | null>(null);
  const stopManual = useRef<() => void>(() => {});
  const [ready, setReady] = useState(false);
  const [error, setError] = useState("");
  const [testing, setTesting] = useState(false);
  const [test, setTest] = useState<ChannelTest | null>(null);
  const [ear, setEar] = useState<{ side: Side; how: string } | null>(null);
  const [volume, setVolume] = useState(30);
  const [sensors, setSensors] = useState(NO_SENSORS);
  const [privateOn, setPrivateOn] = useState(false);
  const [answers, setAnswers] = useState<{ heard: boolean | null; friend: boolean | null }>({ heard: null, friend: null });
  const [copied, setCopied] = useState("");

  const atEar = isAtEar(sensors);
  const privatePlaying = ready && privateOn && atEar && ear !== null;
  const earSide = ear?.side;

  useEffect(() => {
    const onTilt = (e: DeviceOrientationEvent) => setSensors((s) => withReading(s, { beta: e.beta, gamma: e.gamma }));
    addEventListener("deviceorientation", onTilt);
    return () => removeEventListener("deviceorientation", onTilt);
  }, []);

  // Private play: the clip loops on the earpiece channel only while AT EAR, and stops the moment it is not.
  useEffect(() => {
    if (!privatePlaying || !audio.current || !earSide) return;
    return playClip(audio.current, earSide, true);
  }, [privatePlaying, earSide]);

  async function runChannelTest() {
    const a = audio.current;
    if (!a) return;
    setTesting(true);
    setError("");
    let stream: MediaStream | undefined;
    try {
      stream = await navigator.mediaDevices.getUserMedia({
        audio: { echoCancellation: false, noiseSuppression: false, autoGainControl: false },
      });
      const an = new AnalyserNode(a.ctx, { fftSize: 1024 });
      // Band-pass at the tone so room noise does not swamp the quiet (earpiece) channel.
      a.ctx.createMediaStreamSource(stream).connect(new BiquadFilterNode(a.ctx, { type: "bandpass", frequency: 1000, Q: 4 })).connect(an);
      await sleep(300); // let the mic settle
      tone(a.ctx, "left", 400);
      const left = await level(an, 800);
      tone(a.ctx, "right", 400);
      const right = await level(an, 800);
      const silence = await level(an, 800);
      const verdict = channelVerdict(left, right, silence);
      if (verdict.ear) setEar({ side: verdict.ear, how: "from channel test" });
      setTest({
        left, right, silence,
        maxChannels: a.ctx.destination.maxChannelCount,
        orientation: screen.orientation?.type ?? "unknown",
        outputLatency: a.ctx.outputLatency,
      });
    } catch (e) {
      setError(`Channel test: ${message(e)}`);
    } finally {
      // Mic off between runs, so the clip tests play in normal media mode.
      stream?.getTracks().forEach((t) => t.stop());
      setTesting(false);
    }
  }

  async function start() {
    setError("");
    // iOS asks for motion permission and only inside the tap; Android has no such API.
    const motion = DeviceOrientationEvent as unknown as { requestPermission?: () => Promise<string> };
    void motion.requestPermission?.().catch(() => {});
    try {
      const ctx = new AudioContext();
      const clipGain = new GainNode(ctx, { gain: volume / 100 });
      clipGain.connect(ctx.destination);
      const clip = await ctx.decodeAudioData(await (await fetch(CLIP_URL)).arrayBuffer());
      audio.current = { ctx, clip, clipGain };
      setReady(true);
      await runChannelTest();
    } catch (e) {
      setError(`Start: ${message(e)}`);
    }
  }

  function playOnce(side: Side) {
    stopManual.current();
    if (audio.current) stopManual.current = playClip(audio.current, side, false);
  }

  function changeVolume(v: number) {
    setVolume(v);
    if (audio.current) audio.current.clipGain.gain.value = v / 100;
  }

  const onTouch = (e: ReactTouchEvent) => setSensors((s) => withReading(s, readTouches(e.nativeEvent)));
  const onCancel = (e: ReactTouchEvent) =>
    setSensors((s) => ({ ...withReading(s, readTouches(e.nativeEvent)), cancels: s.cancels + 1 }));

  const verdict = test && channelVerdict(test.left, test.right, test.silence);
  const results = ready
    ? [
        "Munshi ear test (/dev/ear)",
        `Device: ${navigator.userAgent}`,
        test
          ? `Channel test: left ${db(test.left)}, right ${db(test.right)}, silence ${db(test.silence)}, left-right ${db(test.left - test.right)}`
          : "Channel test: not run",
        verdict && `Verdict: ${verdict.text}`,
        test &&
          `maxChannelCount ${test.maxChannels}, orientation ${test.orientation}, outputLatency ${Math.round(test.outputLatency * 1000)} ms`,
        `Earpiece channel used: ${ear ? `${ear.side.toUpperCase()} (${ear.how})` : "none"}`,
        `Volume: ${volume}%`,
        `Ear detection peaks: touches ${sensors.peakTouches}, radius ${sensors.peakRadius.toFixed(0)} px, force ${sensors.peakForce.toFixed(2)}, AT EAR ${sensors.atEarCount} times, touchcancel ${sensors.cancels}`,
        `Heard it in my ear: ${yesNo(answers.heard)}`,
        `Friend 1 m away could hear it: ${yesNo(answers.friend)}`,
      ]
        .filter(Boolean)
        .join("\n")
    : "";

  const yesNoRow = (label: string, key: "heard" | "friend") => (
    <div className="flex flex-col gap-2">
      <span className="font-bold">{label}</span>
      <div className="grid grid-cols-2 gap-2">
        {[true, false].map((v) => (
          <button key={String(v)} className={toggle(answers[key] === v)} aria-pressed={answers[key] === v}
            onClick={() => setAnswers((a) => ({ ...a, [key]: v }))}>
            {v ? "Yes" : "No"}
          </button>
        ))}
      </div>
    </div>
  );

  return (
    <main className="mx-auto flex min-h-dvh w-full max-w-md flex-col gap-8 bg-porcelain p-4 text-ink">
      <section className="flex flex-col gap-3">
        <h1 className="text-2xl font-bold">Ear test</h1>
        <p>Can this phone play speech only through the earpiece? Turn media volume up, then tap Start.</p>
        <button className={primary} onClick={() => void start()} disabled={ready}>
          {ready ? "Started" : "Start"}
        </button>
        {error && <p className="font-bold text-error">{error}</p>}
      </section>

      <section className="flex flex-col gap-3">
        <h2 className="text-xl font-bold">1. Channel test</h2>
        <p>Phone flat on a table, in portrait. Stay quiet: it plays a short beep on the left, then the right.</p>
        <button className={primary} onClick={() => void runChannelTest()} disabled={!ready || testing}>
          {testing ? "Listening…" : "Run channel test again"}
        </button>
        {test && verdict && (
          <div className="flex flex-col gap-1 rounded-xl border-2 border-ink bg-white p-3">
            <p className="text-xl font-bold">{verdict.text}</p>
            <p>Left {db(test.left)} · Right {db(test.right)} · Silence {db(test.silence)}</p>
            <p>
              Left/right: {db(test.left - test.right)} ({(10 ** ((test.left - test.right) / 20)).toFixed(2)}×)
            </p>
            <p>
              maxChannelCount {test.maxChannels} · {test.orientation} · output latency {Math.round(test.outputLatency * 1000)} ms
            </p>
          </div>
        )}
      </section>

      <section className="flex flex-col gap-3">
        <h2 className="text-xl font-bold">2. Ear check</h2>
        <p>
          Hold the phone to your ear like a call, tap a button, and note whether you hear it in your ear, and whether a
          friend 1 metre away can hear it.
        </p>
        <label className="flex flex-col gap-1 font-bold">
          Volume {volume}%
          <input type="range" min={0} max={100} value={volume} className="h-12 w-full"
            onChange={(e) => changeVolume(Number(e.target.value))} />
        </label>
        <div className="grid grid-cols-2 gap-2">
          <button className={primary} onClick={() => playOnce("left")} disabled={!ready}>Play clip on LEFT</button>
          <button className={primary} onClick={() => playOnce("right")} disabled={!ready}>Play clip on RIGHT</button>
        </div>
      </section>

      <section className="flex flex-col gap-3">
        <h2 className="text-xl font-bold">3. Private play</h2>
        <p>
          Pick the earpiece channel (the channel test picks it for you on stereo phones), turn Private play on, scroll so
          the grey box fills the screen, then hold the phone to your ear. The clip loops only while the box says AT EAR.
        </p>
        <div className="grid grid-cols-2 gap-2">
          {(["left", "right"] as const).map((side) => (
            <button key={side} className={toggle(ear?.side === side)} aria-pressed={ear?.side === side}
              onClick={() => setEar({ side, how: "picked" })}>
              Earpiece {side.toUpperCase()}
            </button>
          ))}
        </div>
        <button className={toggle(privateOn)} aria-pressed={privateOn} disabled={!ready || !ear}
          onClick={() => setPrivateOn((on) => !on)}>
          Private play: {privateOn ? "ON" : "OFF"}
        </button>
        <dl className="grid grid-cols-2 gap-x-3 font-mono text-sm">
          <dt>touches</dt><dd>{sensors.touches} (peak {sensors.peakTouches})</dd>
          <dt>radiusX / Y</dt><dd>{sensors.radiusX.toFixed(0)} / {sensors.radiusY.toFixed(0)} px (peak {sensors.peakRadius.toFixed(0)})</dd>
          <dt>force</dt><dd>{sensors.force.toFixed(2)} (peak {sensors.peakForce.toFixed(2)})</dd>
          <dt>beta / gamma</dt><dd>{sensors.beta?.toFixed(0) ?? "–"}° / {sensors.gamma?.toFixed(0) ?? "–"}°</dd>
          <dt>AT EAR entries</dt><dd>{sensors.atEarCount}</dd>
          <dt>touchcancel</dt><dd>{sensors.cancels}</dd>
        </dl>
        <div
          className={`flex h-[65vh] select-none flex-col items-center justify-center gap-2 rounded-xl border-2 border-ink text-center ${atEar ? "bg-cobalt text-white" : "bg-hairline"}`}
          style={{ touchAction: "none" }}
          onTouchStart={onTouch} onTouchMove={onTouch} onTouchEnd={onTouch} onTouchCancel={onCancel}
        >
          <p className="text-4xl font-bold">{atEar ? "AT EAR" : "not at ear"}</p>
          <p>{privatePlaying ? `Playing on ${earSide?.toUpperCase()}` : privateOn ? "Private play waiting" : "Private play off"}</p>
          <p className="font-mono text-sm">AT EAR = (radius ≥ 25 px or ≥ 3 touches) and beta 50–130°</p>
        </div>
      </section>

      <section className="flex flex-col gap-3">
        <h2 className="text-xl font-bold">4. Results</h2>
        {yesNoRow("Heard it in my ear", "heard")}
        {yesNoRow("Friend 1 m away could hear it", "friend")}
        <pre className="whitespace-pre-wrap break-words rounded-xl border-2 border-ink bg-white p-3 font-mono text-sm">
          {results || "Tap Start first."}
        </pre>
        <button className={primary} disabled={!ready}
          onClick={() => navigator.clipboard.writeText(results).then(() => setCopied("Copied. Paste it into the GitHub issue."), (e) => setCopied(`Copy failed (${message(e)}): select the text above instead.`))}>
          Copy results
        </button>
        {copied && <p>{copied}</p>}
      </section>
    </main>
  );
}
