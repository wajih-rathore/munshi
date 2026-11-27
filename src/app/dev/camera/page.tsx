"use client";
// Dev-only harness for the camera engine (no design work). ?mode=bill|note|qr starts a mode on load (used by e2e).
import { useEffect, useRef, useState } from "react";
import { enCamera } from "@/lib/i18n/en-camera";
import { parseEmvQr } from "@/lib/qr/emv";
import { captureDocument, openCamera } from "@/verbi/camera/capture";
import { loadCv } from "@/verbi/camera/cv";
import { type GuidanceState, type Quad, startGuidance } from "@/verbi/camera/guidance";
import { ocrBill } from "@/verbi/camera/ocr";
import { scanQr } from "@/verbi/camera/qr";
import { readBillWithVision, readNote } from "@/verbi/camera/vision";

const MODES = ["bill", "note", "qr"] as const;
type Mode = (typeof MODES)[number];
const message = (e: unknown) => (e instanceof Error ? e.message : String(e));

export default function CameraDevPage() {
  const video = useRef<HTMLVideoElement>(null);
  const stop = useRef<() => void>(() => {});
  const [state, setState] = useState("idle");
  const [quad, setQuad] = useState<Quad | null>(null);
  const [prompts, setPrompts] = useState<GuidanceState[]>([]);
  const [result, setResult] = useState("");

  async function run(mode: Mode) {
    stop.current();
    setState(mode);
    setQuad(null);
    setPrompts([]);
    setResult("");
    const v = video.current!;
    try {
      if (mode === "bill") await loadCv(); // before the camera, so the e2e fake video is seen from its first frame
      if (!v.srcObject) await openCamera(v);
      if (mode === "bill") {
        stop.current = await startGuidance(v, async (u) => {
          setState(u.state);
          setQuad(u.quad);
          if (u.prompt) setPrompts((p) => [...p, u.prompt!]);
          if (u.state !== "captured" || !u.quad) return;
          setResult("reading");
          const page = await captureDocument(v, u.quad);
          const ocr = await ocrBill(page.canvas);
          setResult(JSON.stringify(ocr, null, 1));
          if (ocr.needsVision) {
            const bill = await readBillWithVision(page.base64).catch(message);
            setResult((r) => `${r}\nvision: ${JSON.stringify(bill)}`);
          }
        });
      } else if (mode === "qr") {
        const ac = new AbortController();
        stop.current = () => ac.abort();
        const raw = await scanQr(v, ac.signal);
        let parsed: string;
        try {
          parsed = JSON.stringify(parseEmvQr(raw));
        } catch (e) {
          parsed = `parse error: ${message(e)}`;
        }
        setResult(`raw: ${raw}\nparsed: ${parsed}`);
      } else {
        await new Promise((r) => setTimeout(r, 1000)); // let exposure settle
        setResult(`note: ${await readNote(v)}`);
      }
    } catch (e) {
      setResult(`error: ${message(e)}`);
    }
  }

  useEffect(() => {
    const mode = new URLSearchParams(location.search).get("mode");
    // A timer, so React's dev double-mount cancels the first start instead of opening two loops.
    const t = setTimeout(() => MODES.includes(mode as Mode) && void run(mode as Mode));
    return () => {
      clearTimeout(t);
      stop.current();
    };
  }, []);

  return (
    <main className="flex flex-col gap-3 p-4 font-mono text-sm">
      <div className="flex gap-2">
        {MODES.map((m) => (
          <button key={m} className="border px-3 py-1" onClick={() => void run(m)}>
            {m}
          </button>
        ))}
      </div>
      <div className="relative w-full max-w-[480px]">
        <video ref={video} className="block w-full" muted playsInline aria-label="Camera preview" />
        {quad && (
          <svg className="absolute inset-0 h-full w-full" viewBox="0 0 1 1" preserveAspectRatio="none" aria-hidden>
            <polygon
              points={[quad.tl, quad.tr, quad.br, quad.bl].map((p) => `${p.x},${p.y}`).join(" ")}
              fill="none"
              stroke="lime"
              strokeWidth={0.008}
            />
          </svg>
        )}
      </div>
      <p data-testid="state">state: {state}</p>
      <ol data-testid="prompts">
        {prompts.map((p, i) => (
          <li key={i}>
            {p}: {enCamera.guidance[p]}
          </li>
        ))}
      </ol>
      <pre data-testid="result" className="whitespace-pre-wrap">
        {result}
      </pre>
    </main>
  );
}
