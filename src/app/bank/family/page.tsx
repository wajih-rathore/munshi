// Family Guard settings: who the guardian is. Set from the bank app, never by typing in Munshi.
import type { Metadata } from "next";
import { BANK_NAME } from "@/config/app";
import { FamilyGuard } from "@/bank/FamilyGuard";
import { enBank } from "@/lib/i18n/en-bank";

export const metadata: Metadata = { title: `${enBank.family.title} · ${BANK_NAME}` };

export default function FamilyPage() {
  return <FamilyGuard />;
}
