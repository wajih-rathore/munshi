"use client";
import { ArrowLeft } from "lucide-react";
import { useEffect, useState, type FormEvent } from "react";
import { DEFAULT_GUARDIAN, GuardianSchema, normalisePhone, type Guardian } from "@/lib/guardian";
import { enBank } from "@/lib/i18n/en-bank";
import { Button, Card, Face, Surface } from "@/ui";
import { faceUrl, GUARDIAN_FACE_IDS } from "@/ui/faces";
import { loadGuardian } from "./api";

const INPUT =
  "mt-2 block min-h-14 w-full rounded-control border-2 border-fg-2 bg-raised px-4 text-body text-fg focus-visible:outline-offset-2";
const t = enBank.family;

/** Family Guard: a sighted family member sets who the guardian is. Typing is fine here; it is never asked on Munshi. */
export function FamilyGuard() {
  const [saved, setSaved] = useState<Guardian | null>(null);
  const [name, setName] = useState("");
  const [face, setFace] = useState<Guardian["face"]>(DEFAULT_GUARDIAN.face);
  const [phone, setPhone] = useState("");
  const [status, setStatus] = useState<"idle" | "saved" | "failed">("idle");
  const [phoneBad, setPhoneBad] = useState(false);

  useEffect(() => {
    loadGuardian().then((g) => {
      setSaved(g);
      setName(g.name);
      setFace(g.face);
      setPhone(g.phone ?? "");
    });
  }, []);

  async function save(e?: FormEvent) {
    e?.preventDefault();
    setStatus("idle");
    const bad = phone.trim() !== "" && normalisePhone(phone.trim()) === null;
    setPhoneBad(bad);
    if (bad) return;
    try {
      const res = await fetch("/api/account/guardian", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ name, face, phone }),
      });
      const next = GuardianSchema.safeParse(res.ok ? await res.json() : null);
      if (!next.success) return setStatus("failed");
      setSaved(next.data);
      setPhone(next.data.phone ?? "");
      setStatus("saved");
    } catch {
      setStatus("failed");
    }
  }

  return (
    <Surface kind="bank" className="min-h-dvh">
      <main className="mx-auto max-w-xl px-6 pt-[calc(env(safe-area-inset-top)+0.5rem)] pb-[calc(env(safe-area-inset-bottom)+2rem)]">
        <Button variant="quiet" href="/bank" icon={ArrowLeft} className="-ml-2">
          {enBank.home}
        </Button>
        <h1 className="mt-2 text-headline">{t.title}</h1>
        <p className="mt-2 text-body text-fg-2 text-pretty">{t.intro}</p>
        {saved && (
          <Card className="mt-6">
            <form onSubmit={save} className="flex flex-col gap-6">
              <div className="flex items-center gap-4">
                <Face name={name || saved.name} photo={faceUrl(face)} size="lg" decorative />
                <p className="text-title">{saved.name}</p>
              </div>
              <label className="block text-label">
                {t.name}
                <input value={name} onChange={(e) => setName(e.target.value)} required maxLength={40} autoComplete="off" className={INPUT} />
              </label>
              <fieldset>
                <legend className="text-label">{t.face}</legend>
                <div className="mt-2 flex justify-between">
                  {GUARDIAN_FACE_IDS.map((id, i) => (
                    <label key={id} className="relative rounded-full p-1 has-checked:ring-4 has-checked:ring-primary has-focus-visible:outline-2 has-focus-visible:outline-offset-2">
                      <input type="radio" name="face" value={id} checked={face === id} onChange={() => setFace(id)} className="sr-only" aria-label={t.faceOption(i + 1)} />
                      <Face name={t.faceOption(i + 1)} photo={faceUrl(id)} size="sm" decorative />
                    </label>
                  ))}
                </div>
              </fieldset>
              <label className="block text-label">
                {t.phone}
                <input
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  type="tel"
                  inputMode="tel"
                  autoComplete="off"
                  aria-invalid={phoneBad}
                  aria-describedby="phone-hint"
                  className={INPUT}
                />
              </label>
              <p id="phone-hint" role={phoneBad ? "alert" : undefined} className={`-mt-4 text-caption ${phoneBad ? "text-error" : "text-fg-2"}`}>
                {phoneBad ? t.phoneBad : t.phoneHint}
              </p>
              <div>
                <p role="status" className="mb-2 min-h-6 text-center text-label">
                  {status === "saved" ? t.saved : status === "failed" ? t.failed : ""}
                </p>
                <Button size="lg" onClick={() => void save()} className="w-full">
                  {t.save}
                </Button>
              </div>
            </form>
          </Card>
        )}
      </main>
    </Surface>
  );
}
