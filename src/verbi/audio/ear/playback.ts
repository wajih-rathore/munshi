// Private speech on the earpiece only. Chrome cannot pick the output device, but stereo phones drive the earpiece as
// one channel, so the sound is panned fully to that channel. Shared with /dev/ear.
import type { Side } from "./detector";

export const pan = (side: Side) => (side === "left" ? -1 : 1);

/** Play one buffer on one channel through `out`; returns the playing source (call .stop() to end it). */
export function playOnChannel(ctx: AudioContext, buffer: AudioBuffer, side: Side, out: AudioNode, opts: { loop?: boolean; at?: number } = {}) {
  const src = new AudioBufferSourceNode(ctx, { buffer, loop: opts.loop ?? false });
  src.connect(new StereoPannerNode(ctx, { pan: pan(side) })).connect(out);
  src.start(opts.at ?? 0);
  return src;
}

const GAP = 0.06; // s between clips, like a phone-banking line
const loaded = new Map<string, Promise<AudioBuffer>>();

/** Clips are fetched and decoded once, and kept. */
const clip = (ctx: AudioContext, id: string) => {
  let p = loaded.get(id);
  if (!p) {
    p = fetch(`/audio/en/${id}.wav`).then((r) => r.arrayBuffer()).then((b) => ctx.decodeAudioData(b));
    p.catch(() => loaded.delete(id)); // a failed fetch is tried again next time
    loaded.set(id, p);
  }
  return p;
};

/** Play the clips back to back on the earpiece channel. `done` resolves true when all played, false when stopped. */
export function playClips(ctx: AudioContext, ids: readonly string[], side: Side, volume: number) {
  let stopped = false;
  let sources: AudioBufferSourceNode[] = [];
  let finish: (played: boolean) => void = () => {};
  const done = new Promise<boolean>((r) => (finish = r));
  const out = new GainNode(ctx, { gain: volume });
  out.connect(ctx.destination);
  void Promise.all(ids.map((id) => clip(ctx, id))).then(
    (buffers) => {
      if (stopped) return;
      if (!buffers.length) return finish(true);
      let at = ctx.currentTime + 0.05;
      sources = buffers.map((b) => {
        const src = playOnChannel(ctx, b, side, out, { at });
        at += b.duration + GAP;
        return src;
      });
      sources[sources.length - 1].onended = () => finish(!stopped);
    },
    () => finish(false), // shortcut: a clip that will not load drops the whole line; fine while clips ship with the app
  );
  return {
    done,
    stop() {
      stopped = true;
      sources.forEach((s) => s.stop());
      out.disconnect();
      finish(false);
    },
  };
}
