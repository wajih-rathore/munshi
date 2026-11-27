"use client";
// TODO(camera): temporary stand-in so the bill, note and QR flows work end to end. When the camera agent's
// <CameraScreen mode onResult onCancel /> (src/verbi/screens/camera, branch feat/screen-camera) is on main, mount it
// in VerbiApp instead and delete this file. It only wires the engine in src/verbi/camera: no frame, quad or torch.
import { useEffect, useRef } from "react";
import type { BillInfo } from "@/lib/contracts";
import { enCamera } from "@/lib/i18n/en-camera";
import { enIntegration } from "@/lib/i18n/en-integration";
import { enScreens } from "@/lib/i18n/en-screens";
import { parseEmvQr } from "@/lib/qr/emv";
import { Button, Surface } from "@/ui";
import { playEarcon } from "@/verbi/audio/earcons";
import { speak } from "@/verbi/audio/tts";
import { captureDocument, openCamera, stopCamera } from "@/verbi/camera/capture";
import { startGuidance } from "@/verbi/camera/guidance";
import { ocrBill, releaseOcr } from "@/verbi/camera/ocr";
import { scanQr } from "@/verbi/camera/qr";
import { readBillWithVision, readNote } from "@/verbi/camera/vision";
import type { CameraResult, ScanMode } from "@/verbi/dialogue";

const t = enIntegration.camera;

async function readBill(video: HTMLVideoElement, signal: AbortSignal): Promise<BillInfo> {
  return new Promise((resolve, reject) => {
    let stop = () => {};
    signal.addEventListener("abort", () => stop(), { once: true });
    startGuidance(video, (u) => {
      if (u.prompt) void speak(enCamera.guidance[u.prompt], { interrupt: true });
      if (u.state !== "captured" || !u.quad) return;
      stop();
      playEarcon("understood");
      void speak(t.reading);
      captureDocument(video, u.quad)
        .then(async (page) => {
          const ocr = await ocrBill(page.canvas);
          return ocr.needsVision ? readBillWithVision(page.base64) : (ocr.bill as BillInfo); // complete when !needsVision
        })
        .then(resolve, reject)
        .finally(() => void releaseOcr());
    }).then((s) => (signal.aborted ? s() : (stop = s)), reject);
  });
}

async function scan(mode: ScanMode, video: HTMLVideoElement, signal: AbortSignal): Promise<CameraResult> {
  await openCamera(video);
  if (mode === "bill") return { mode, bill: await readBill(video, signal) };
  if (mode === "qr") return { mode, qr: parseEmvQr(await scanQr(video, signal)) }; // the app asks the bank for the title
  await new Promise((r) => setTimeout(r, 1000)); // let exposure settle
  return { mode, note: await readNote(video) };
}

export function TempCamera({ mode, onResult, onCancel }: { mode: ScanMode; onResult: (r: CameraResult) => void; onCancel: () => void }) {
  const video = useRef<HTMLVideoElement>(null);
  const live = useRef({ onResult, onCancel });
  useEffect(() => {
    live.current = { onResult, onCancel };
  });

  useEffect(() => {
    const v = video.current!;
    const ac = new AbortController();
    scan(mode, v, ac.signal).then(
      (r) => !ac.signal.aborted && live.current.onResult(r),
      (e: unknown) => {
        if (ac.signal.aborted) return;
        const denied = e instanceof Error && (e.name === "NotAllowedError" || e.name === "NotFoundError");
        void speak(denied ? t.noCamera : t.failed);
        live.current.onCancel();
      },
    );
    return () => {
      ac.abort();
      stopCamera(v);
    };
  }, [mode]);

  return (
    <Surface kind="verbi" safe className="flex h-dvh flex-col">
      <main className="relative flex min-h-0 flex-1 flex-col">
        <video ref={video} muted playsInline aria-hidden className="absolute inset-0 size-full object-cover" />
        <h1 className="relative bg-void/80 px-6 py-4 text-v-md">{t.title[mode]}</h1>
        <div className="relative mt-auto bg-void/80 px-6 pt-4 pb-6">
          <Button size="lg" variant="secondary" speakOnTouch onClick={onCancel} className="w-full">
            {enScreens.common.cancel}
          </Button>
        </div>
      </main>
    </Surface>
  );
}
