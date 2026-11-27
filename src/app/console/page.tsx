// D: presenter console (live mirror, what the bank received, red-team buttons, scenario control).
import { en } from "@/lib/i18n/en";

export default function Console() {
  return (
    <main className="p-6">
      <h1 className="text-2xl font-semibold">{en.console.title}</h1>
      <p>{en.placeholder}</p>
    </main>
  );
}
