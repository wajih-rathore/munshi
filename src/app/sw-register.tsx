"use client";
import { useEffect } from "react";

/** Registers public/sw.js: Munshi becomes installable and Family Guard alerts can show as phone notifications. */
export function SwRegister() {
  useEffect(() => {
    navigator.serviceWorker?.register("/sw.js", { updateViaCache: "none" }).catch(() => {});
  }, []);
  return null;
}
