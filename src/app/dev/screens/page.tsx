// /dev/screens: every Verbi screen in every state, for review and screenshots (docs/screens/verbi/).
import type { Metadata } from "next";
import { Screens } from "./Screens";

export const metadata: Metadata = { title: "Munshi screens", robots: { index: false } };

export default function DevScreensPage() {
  return <Screens />;
}
