// On-device English bill OCR (tesseract.js) on the flattened page from captureDocument().
// Worker, wasm core and English model are hashed same-origin assets, fetched on the first read only:
// tesseract.js 20 KB, worker 111 KB, core 3.9 MB raw (1.1 MB brotli), eng model 2.95 MB (already gzipped, kept in IndexedDB).
import type { Worker } from "tesseract.js";
import type { BillInfo } from "@/lib/contracts";
import { extractBillFields } from "./bill-text";

/** `needsVision`: a field is missing, guessed by a fallback, or the text is low confidence (e.g. an Urdu bill),
 *  so the app should send the photo to /api/vision instead. */
export type OcrBill = { bill: Partial<BillInfo>; confidence: number; needsVision: boolean };

const MIN_CONFIDENCE = 0.75; // English spike bills read at 0.93-0.95; Urdu bills under eng read at 0.52-0.59
const REQUIRED = ["biller", "consumerNumber", "month", "amountDue", "dueDate"] as const;
// wasm-feature-detect's SIMD probe (what tesseract.js uses to pick its core)
const SIMD = new Uint8Array([0, 97, 115, 109, 1, 0, 0, 0, 1, 5, 1, 96, 0, 1, 123, 3, 2, 1, 0, 10, 10, 1, 8, 0, 65, 0, 253, 15, 253, 98, 11]);

let worker: Promise<Worker> | undefined;

const request = <T>(r: IDBRequest<T>) =>
  new Promise<T>((resolve, reject) => {
    r.onsuccess = () => resolve(r.result);
    r.onerror = () => reject(r.error);
  });

/** tesseract.js 7 cannot take model bytes directly (its initialize() joins Lang objects by .data, not .code), so the
 *  self-hosted model goes where its language cache looks: idb-keyval's default store, key `${cachePath}/eng.traineddata`.
 *  cachePath is the hashed asset path, so a new model gets a new key. */
async function primeModelCache(model: URL): Promise<string> {
  const open = indexedDB.open("keyval-store");
  open.onupgradeneeded = () => open.result.createObjectStore("keyval");
  const db = await request(open);
  const store = (mode: IDBTransactionMode) => db.transaction("keyval", mode).objectStore("keyval");
  const key = `${model.pathname}/eng.traineddata`;
  try {
    if (await request(store("readonly").count(key))) return model.pathname;
    const res = await fetch(model);
    if (!res.ok) throw new Error(`OCR model download failed (${res.status})`);
    const bytes = new Uint8Array(await res.arrayBuffer()); // before opening the transaction: it closes on await
    await request(store("readwrite").put(bytes, key));
    return model.pathname;
  } finally {
    db.close();
  }
}

function getWorker(): Promise<Worker> {
  worker ??= (async () => {
    const cachePath = await primeModelCache(new URL("@tesseract.js-data/eng/4.0.0_best_int/eng.traineddata.gz", import.meta.url));
    const { createWorker, PSM } = await import("tesseract.js");
    const w = await createWorker("eng", 1 /* LSTM only */, {
      workerPath: new URL("tesseract.js/dist/worker.min.js", import.meta.url).href,
      corePath: WebAssembly.validate(SIMD)
        ? new URL("tesseract.js-core/tesseract-core-simd-lstm.wasm.js", import.meta.url).href
        : new URL("tesseract.js-core/tesseract-core-lstm.wasm.js", import.meta.url).href,
      cachePath,
      cacheMethod: "readOnly",
      workerBlobURL: false,
    });
    // Single column, not tesseract.js's single-block default: keeps bill table rows (label + value) on one line.
    await w.setParameters({ tessedit_pageseg_mode: PSM.SINGLE_COLUMN });
    return w;
  })().catch((e) => {
    worker = undefined; // allow a retry
    throw e;
  });
  return worker;
}

export async function ocrBill(page: HTMLCanvasElement): Promise<OcrBill> {
  const { data } = await (await getWorker()).recognize(page);
  const { fields, fallbacks } = extractBillFields(data.text);
  const confidence = data.confidence / 100;
  const complete = REQUIRED.every((k) => fields[k] !== undefined);
  return { bill: fields, confidence, needsVision: !complete || fallbacks.length > 0 || confidence < MIN_CONFIDENCE };
}

/** Frees the OCR worker (~100 MB of wasm memory) once the bill is read. */
export async function releaseOcr() {
  const w = worker;
  worker = undefined;
  await w?.then((x) => x.terminate(), () => undefined);
}
