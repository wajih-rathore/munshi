// C1/C2: Family Guard on the guardian's phone (alerts with Call / Block / Allow). ?dev=1 adds a local demo driver.
import type { Metadata, Viewport } from "next";
import { GuardianApp } from "@/guardian/GuardianApp";
import { enGuardian } from "@/lib/i18n/en-guardian-console";

export const metadata: Metadata = { title: enGuardian.docTitle };
export const viewport: Viewport = { themeColor: "#F3F4F0" };

export default async function Guardian({ searchParams }: PageProps<"/guardian">) {
  return <GuardianApp dev={(await searchParams).dev === "1"} />;
}
