// C1/C2: Family Guard on the guardian's phone (alerts with Call / Block / Allow).
import { en } from "@/lib/i18n/en";

export default function Guardian() {
  return (
    <main className="p-6">
      <h1 className="text-2xl font-semibold">{en.guardian.title}</h1>
      <p>{en.placeholder}</p>
    </main>
  );
}
