// Camera stream and stills: open the back camera, grab a frame, or cut out the detected page flat (perspective
// warp, as jscanify's extractPaper) as a JPEG for /api/vision and OCR.
import { loadCv } from "./cv";
import type { Quad } from "./guidance";

export type Still = { canvas: HTMLCanvasElement; base64: string }; // base64 JPEG without the data: prefix

const PAGE_WIDTH = 1000; // the spike OCR'd 1000 px wide warps as well as the clean PNG
const NOTE_MAX = 1280;

/** Back camera at the highest resolution offered (the 640x480 default is too coarse for OCR). */
export async function openCamera(video: HTMLVideoElement): Promise<MediaStream> {
  const stream = await navigator.mediaDevices.getUserMedia({
    audio: false,
    video: { facingMode: "environment", width: { ideal: 1920 }, height: { ideal: 1920 } },
  });
  video.srcObject = stream;
  video.muted = true;
  video.playsInline = true;
  await video.play();
  return stream;
}

/** Switches the torch of the camera playing in `video`; null when it has none (desktops, most front cameras). */
export function torchControl(video: HTMLVideoElement): ((on: boolean) => Promise<void>) | null {
  const track = (video.srcObject as MediaStream | null)?.getVideoTracks()[0];
  const caps = track?.getCapabilities?.() as { torch?: boolean } | undefined;
  return track && caps?.torch ? (on) => track.applyConstraints({ advanced: [{ torch: on } as MediaTrackConstraintSet] }) : null;
}

export function stopCamera(video: HTMLVideoElement) {
  (video.srcObject as MediaStream | null)?.getTracks().forEach((t) => t.stop());
  video.srcObject = null;
}

function toStill(canvas: HTMLCanvasElement): Still {
  return { canvas, base64: canvas.toDataURL("image/jpeg", 0.85).split(",")[1] };
}

/** The current frame, scaled down to at most 1280 px on the long side (for note reading). */
export function captureFrame(video: HTMLVideoElement): Still {
  const k = Math.min(1, NOTE_MAX / Math.max(video.videoWidth, video.videoHeight));
  const canvas = document.createElement("canvas");
  canvas.width = Math.round(video.videoWidth * k);
  canvas.height = Math.round(video.videoHeight * k);
  canvas.getContext("2d")!.drawImage(video, 0, 0, canvas.width, canvas.height);
  return toStill(canvas);
}

/** The page inside `quad` (0..1 coordinates from guidance), flattened from the full-resolution frame. */
export async function captureDocument(video: HTMLVideoElement, quad: Quad): Promise<Still> {
  const { cv } = await loadCv();
  const [w, h] = [video.videoWidth, video.videoHeight];
  const full = document.createElement("canvas");
  [full.width, full.height] = [w, h];
  full.getContext("2d")!.drawImage(video, 0, 0);
  const px = [quad.tl, quad.tr, quad.bl, quad.br].map((p) => ({ x: p.x * w, y: p.y * h }));
  const [tl, tr, bl, br] = px;
  // Output aspect from the mean edge lengths, so bills of any size come out unstretched.
  const ratio = (Math.hypot(bl.x - tl.x, bl.y - tl.y) + Math.hypot(br.x - tr.x, br.y - tr.y)) /
    (Math.hypot(tr.x - tl.x, tr.y - tl.y) + Math.hypot(br.x - bl.x, br.y - bl.y));
  const outW = PAGE_WIDTH, outH = Math.round(PAGE_WIDTH * ratio);
  const img = cv.imread(full), out = new cv.Mat();
  const src = cv.matFromArray(4, 1, cv.CV_32FC2, px.flatMap((p) => [p.x, p.y]));
  const dst = cv.matFromArray(4, 1, cv.CV_32FC2, [0, 0, outW, 0, 0, outH, outW, outH]);
  const m = cv.getPerspectiveTransform(src, dst);
  cv.warpPerspective(img, out, m, new cv.Size(outW, outH), cv.INTER_LINEAR, cv.BORDER_CONSTANT, new cv.Scalar());
  const canvas = document.createElement("canvas");
  cv.imshow(canvas, out);
  for (const x of [img, out, src, dst, m]) x.delete();
  return toStill(canvas);
}
