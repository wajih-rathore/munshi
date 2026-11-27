// Lazy opencv.js loader. The file is emitted by the bundler as a hashed same-origin static asset (not a CDN, and
// not parsed into the JS bundle), so an installed PWA can cache it with the app. Fetched only when a camera mode
// opens: 10.9 MB raw, ~2.5 MB brotli / 3.5 MB gzip on the wire.
export type CV = typeof import("@techstark/opencv-js");

let ready: Promise<{ cv: CV }> | undefined;

/** Resolves once the wasm runtime is up. Wrapped in an object because Emscripten's Module is thenable:
 *  resolving a promise with it directly would recurse forever. */
export function loadCv(): Promise<{ cv: CV }> {
  ready ??= new Promise((resolve, reject) => {
    const s = document.createElement("script");
    s.src = new URL("@techstark/opencv-js/dist/opencv.js", import.meta.url).href;
    s.async = true;
    s.onerror = () => {
      ready = undefined; // allow a retry once the network is back
      reject(new Error("opencv.js failed to load"));
    };
    s.onload = () => {
      const cv = (window as unknown as { cv: CV & { onRuntimeInitialized?: () => void } }).cv;
      if (cv.Mat) resolve({ cv });
      else cv.onRuntimeInitialized = () => resolve({ cv });
    };
    document.head.append(s);
  });
  return ready;
}
