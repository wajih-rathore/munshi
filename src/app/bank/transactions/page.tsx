// A2: transactions list, the same data Verbi reads aloud.
import type { Metadata } from "next";
import { BANK_NAME } from "@/config/app";
import { Transactions } from "@/bank/Transactions";
import { enBank } from "@/lib/i18n/en-bank";

export const metadata: Metadata = { title: `${enBank.transactions} · ${BANK_NAME}` };

export default function TransactionsPage() {
  return <Transactions />;
}
