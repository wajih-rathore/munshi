// A1: Sahulat Bank home (host app): balance card, recent activity, and the button that opens Verbi.
import Link from "next/link";
import { en } from "@/lib/i18n/en";

export default function BankHome() {
  return (
    <main className="p-6">
      <h1 className="text-2xl font-semibold">{en.bankName}</h1>
      <p>{en.placeholder}</p>
      <Link href="/verbi" className="mt-6 inline-block rounded bg-black px-4 py-3 text-white">
        {en.bank.openVerbi}
      </Link>
    </main>
  );
}
