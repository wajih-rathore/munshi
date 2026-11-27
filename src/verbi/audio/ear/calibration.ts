// Which stereo channel is the earpiece? A beep on each channel, heard by the bottom mic: the louder one is the
// bottom speaker, so the quieter one is the earpiece. Shared with /dev/ear.
import { enScreens } from "@/lib/i18n/en-screens";
import { EAR, type Side } from "./detector";
import { pan } from "./playback";

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

/** Mic levels (dB) for a tone on each channel and for silence. */
export function channelVerdict(left: number, right: number, silence: number): { text: string; ear: Side | null; mono: boolean } {
  if (Math.max(left, right) < silence + EAR.toneAboveSilence)
    return { text: "Inconclusive: the mic did not hear the tone (turn media volume up)", ear: null, mono: false };
  if (Math.abs(left - right) < EAR.stereoGap) return { text: "Mono: both channels come from the same speaker", ear: null, mono: true };
  const ear: Side = left < right ? "left" : "right";
  return { text: `Stereo: earpiece is ${ear.toUpperCase()}`, ear, mono: false };
}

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

/** Two beeps (left, right) and a silent window, measured by the mic. Throws if the mic is refused. */
export async function measureChannels(ctx: AudioContext): Promise<{ left: number; right: number; silence: number }> {
  const stream = await navigator.mediaDevices.getUserMedia({
    audio: { echoCancellation: false, noiseSuppression: false, autoGainControl: false },
  });
  try {
    const an = new AnalyserNode(ctx, { fftSize: 1024 });
    // Band-pass at the tone so room noise does not swamp the quiet (earpiece) channel.
    ctx.createMediaStreamSource(stream).connect(new BiquadFilterNode(ctx, { type: "bandpass", frequency: 1000, Q: 4 })).connect(an);
    await sleep(300); // let the mic settle
    tone(ctx, "left", 400);
    const left = await level(an, 800);
    tone(ctx, "right", 400);
    const right = await level(an, 800);
    const silence = await level(an, 800);
    return { left, right, silence };
  } finally {
    // Mic off, so private speech plays in normal media mode.
    stream.getTracks().forEach((t) => t.stop());
  }
}

// The result, per phone: only a stereo verdict is kept, so a mono or failed check runs again next time.
const KEY = "verbi.earSide";
export const savedEarSide = (): Side | null => {
  const v = typeof localStorage === "undefined" ? null : localStorage.getItem(KEY);
  return v === "left" || v === "right" ? v : null;
};
export const saveEarSide = (side: Side) => localStorage.setItem(KEY, side);

let checking = false;

/**
 * The one-time check when ear mode is turned on: says what is about to happen, beeps, and returns the earpiece side.
 * Mono or no clear answer: says so plainly and returns null (the setting stays off). A stereo answer is kept.
 */
export async function calibrate(ctx: AudioContext | null, say: (text: string) => Promise<void>): Promise<Side | null> {
  const t = enScreens.settings.ear;
  const saved = savedEarSide();
  if (saved || checking) return saved;
  checking = true;
  try {
    await say(t.check);
    const v = ctx ? await measureChannels(ctx).then((m) => channelVerdict(m.left, m.right, m.silence), () => null) : null;
    if (!v?.ear) {
      void say(v?.mono ? t.mono : t.unclear);
      return null;
    }
    saveEarSide(v.ear);
    return v.ear;
  } finally {
    checking = false;
  }
}
