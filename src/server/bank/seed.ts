// Demo seed (see docs/07 "Seed data"): Nasreen Akhtar (Ammi, Rs 84,350), guardian Hamza Akhtar, payees
// Ali Khan / Ali Raza / Bilal (title mismatch) / grocery / LESCO, ~3 weeks of txns incl. the injected memo, scam payee Bilal Ahmed.
import type { Store } from "@/server/store/store";

/** Clears the store and writes the seed. Used by POST /api/demo/reset and tests. */
export async function seed(store: Store): Promise<void> {
  throw new Error("not implemented");
}
