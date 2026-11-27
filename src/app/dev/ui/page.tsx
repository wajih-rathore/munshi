// /dev/ui: every shared component in every state, for review and screenshots (docs/DESIGN.md §4).
import type { Metadata } from "next";
import { Gallery } from "./Gallery";

export const metadata: Metadata = { title: "Design foundations", robots: { index: false } };

export default function DevUiPage() {
  return <Gallery />;
}
