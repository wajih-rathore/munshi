"use client";
// Dev harness for the B4 CameraScreen on its own. ?mode=bill|note|qr. The last onResult / onCancel is written to a
// hidden <output> so e2e can read it.
import { useEffect, useState } from "react";
import type { ScanMode } from "@/verbi/dialogue/types";
import { CameraScreen } from "@/verbi/screens/camera/CameraScreen";

const MODES: readonly string[] = ["bill", "note", "qr"];

export default function CameraScreenDev() {
  const [mode, setMode] = useState<ScanMode | null>(null);
  const [out, setOut] = useState("");
  useEffect(() => {
    const m = new URLSearchParams(location.search).get("mode") ?? "bill";
    const t = setTimeout(() => setMode(MODES.includes(m) ? (m as ScanMode) : "bill")); // after mount: no SSR mismatch
    return () => clearTimeout(t);
  }, []);
  return (
    <>
      {mode && <CameraScreen mode={mode} tone onResult={(r) => setOut(JSON.stringify(r))} onCancel={() => setOut("cancelled")} />}
      <output hidden data-testid="camera-result">
        {out}
      </output>
    </>
  );
}
