// QR scanning from the live video. Native BarcodeDetector where it reads QR (Android Chrome), else jsQR
// (lazy, ~130 KB). Returns the raw payload; parse it with parseEmvQr from "@/lib/qr/emv".
type Detector = { detect(source: CanvasImageSource): Promise<{ rawValue: string }[]> };
type DetectorClass = { new (o: { formats: string[] }): Detector; getSupportedFormats(): Promise<string[]> };

const JSQR_MAX = 800; // jsQR is slow on full-size frames; 800 px still resolves a phone-held payment QR

async function nativeDetector(): Promise<Detector | null> {
  const BD = (globalThis as { BarcodeDetector?: DetectorClass }).BarcodeDetector;
  return BD && (await BD.getSupportedFormats()).includes("qr_code") ? new BD({ formats: ["qr_code"] }) : null;
}

/** Resolves with the first QR payload seen in `video`; rejects when `signal` aborts. */
export async function scanQr(video: HTMLVideoElement, signal?: AbortSignal): Promise<string> {
  const native = await nativeDetector();
  const jsQR = native ? null : (await import("jsqr")).default;
  const canvas = document.createElement("canvas");
  const ctx = canvas.getContext("2d", { willReadFrequently: true })!;

  async function read(): Promise<string | undefined> {
    if (native) return (await native.detect(video))[0]?.rawValue;
    const k = Math.min(1, JSQR_MAX / Math.max(video.videoWidth, video.videoHeight));
    const [w, h] = [Math.round(video.videoWidth * k), Math.round(video.videoHeight * k)];
    [canvas.width, canvas.height] = [w, h];
    ctx.drawImage(video, 0, 0, w, h);
    return jsQR!(ctx.getImageData(0, 0, w, h).data, w, h, { inversionAttempts: "dontInvert" })?.data || undefined;
  }

  return new Promise((resolve, reject) => {
    const step = () => {
      if (signal?.aborted) return reject(signal.reason);
      read().then((raw) => (raw ? resolve(raw) : video.requestVideoFrameCallback(step)), reject);
    };
    step();
  });
}
