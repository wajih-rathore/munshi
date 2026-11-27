// Mounts Verbi full-screen (launched from the A1 button). ?dev=1 adds the demo view switcher.
import type { Metadata, Viewport } from "next";
import { APP_NAME } from "@/config/app";
import { VerbiDemo } from "./VerbiDemo";

export const metadata: Metadata = { title: APP_NAME }; // never names or amounts
export const viewport: Viewport = { themeColor: "#08080A" };

export default async function VerbiPage({ searchParams }: PageProps<"/verbi">) {
  const { dev } = await searchParams;
  return <VerbiDemo dev={dev === "1"} />;
}
