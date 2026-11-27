// /dev/ear: phone test for playing private speech through the earpiece only (Chrome on Android).
import type { Metadata } from "next";
import { EarTest } from "./EarTest";
export const metadata: Metadata = { title: "Ear test", robots: { index: false } };
export default function DevEarPage() {
  return <EarTest />;
}
