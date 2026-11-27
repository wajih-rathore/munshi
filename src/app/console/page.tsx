// D: presenter console (live mirror, what the bank received, red-team buttons, scenario control). ?dev=1 = fixture fallback.
import type { Metadata, Viewport } from "next";
import { ConsoleApp } from "@/console/ConsoleApp";
import { enConsole } from "@/lib/i18n/en-guardian-console";

export const metadata: Metadata = { title: enConsole.docTitle };
export const viewport: Viewport = { themeColor: "#0A0B0D" };

export default async function Console({ searchParams }: PageProps<"/console">) {
  return <ConsoleApp dev={(await searchParams).dev === "1"} />;
}
