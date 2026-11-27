// Mounts Verbi full-screen (launched from the A1 button). ?dev=1 adds the utterance box used by E2E and demos.
import type { Metadata, Viewport } from "next";
import { APP_NAME } from "@/config/app";
import { Verbi } from "@/verbi";

export const metadata: Metadata = { title: APP_NAME }; // never names or amounts
export const viewport: Viewport = { themeColor: "#08080A" };

export default function VerbiPage() {
  return <Verbi />;
}
