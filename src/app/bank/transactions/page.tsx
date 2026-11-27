// A2: transactions list, the same data Verbi reads aloud.
import { en } from "@/lib/i18n/en";

export default function Transactions() {
  return (
    <main className="p-6">
      <h1 className="text-2xl font-semibold">{en.bank.transactions}</h1>
      <p>{en.placeholder}</p>
    </main>
  );
}
