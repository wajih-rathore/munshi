// Fallback recogniser: MediaRecorder capture, then POST /api/stt (Groq Whisper; the server stores nothing).
// Used only when Web Speech is missing. `stt` is VerbiApi.stt; it gets the app language at the press, for Whisper.
import { currentLang, type Lang } from "@/lib/i18n/lang";
import type { Recogniser } from "./index";

type Session = { stopped: boolean; aborted: boolean; rec?: MediaRecorder };

/** Null when the browser cannot record audio. */
export function createRecorder(stt: (audio: Blob, lang: Lang) => Promise<string>): Recogniser | null {
  if (typeof MediaRecorder === "undefined" || !globalThis.navigator?.mediaDevices?.getUserMedia) return null;
  let current: Session | null = null;
  const end = (s: Session, how: "stopped" | "aborted") => {
    s[how] = true;
    if (s.rec?.state === "recording") s.rec.stop();
  };

  return {
    start(h) {
      if (current) end(current, "aborted");
      const session: Session = { stopped: false, aborted: false };
      current = session;
      const lang = currentLang();
      navigator.mediaDevices.getUserMedia({ audio: true }).then(
        (stream) => {
          const release = () => stream.getTracks().forEach((track) => track.stop());
          if (session.aborted) return release();
          if (session.stopped) {
            release();
            return h.onNoSpeech(); // finger lifted before the mic opened
          }
          const chunks: Blob[] = [];
          const rec = new MediaRecorder(stream);
          session.rec = rec;
          rec.ondataavailable = (e) => {
            if (e.data.size) chunks.push(e.data);
          };
          rec.onstop = async () => {
            release();
            if (session.aborted) return;
            const audio = new Blob(chunks, { type: rec.mimeType });
            if (!audio.size) return h.onNoSpeech();
            try {
              const text = (await stt(audio, lang)).trim();
              if (session.aborted) return;
              if (text) h.onFinal(text);
              else h.onNoSpeech();
            } catch {
              if (!session.aborted) h.onError("unavailable"); // 501 without a Groq key, or network
            }
          };
          rec.start();
        },
        (err: unknown) => {
          if (session.aborted) return;
          const name = err instanceof Error ? err.name : "";
          h.onError(name === "NotAllowedError" || name === "SecurityError" ? "denied" : "no_mic");
        },
      );
    },
    stop() {
      if (current) end(current, "stopped");
    },
    abort() {
      if (current) end(current, "aborted");
      current = null;
    },
  };
}
