// Demo views: every screen in every state, with the docs/07 seed people. Used by /verbi?dev=1, /dev/screens
// and the privacy test. Not user-facing copy (names are seed data; reasons come from enCoreLib).
import { enCoreLib } from "@/lib/i18n/en-core-lib";
import { DEMO_FACES } from "@/ui/faces";
import pairQr from "./demo-pair-qr.svg";
import type { Person, VerbiContext, VerbiView } from "./view";

export const DEMO_PEOPLE = {
  ali: { name: "Ali Aan", photo: DEMO_FACES.aliAan, tone: 0 },
  zahidSaid: { name: "Zahid" }, // what she said: no photo, an initials face
  zahidTraders: { name: "MUHAMMAD ZAHID TRADERS" }, // a made-up business title, for the mismatch screen only
  bilalAhmed: { name: "Bilal Ahmed", photo: DEMO_FACES.bilalAhmed },
  lesco: { name: "LESCO", photo: DEMO_FACES.lesco },
  wajih: { name: "Wajih", photo: DEMO_FACES.wajih },
} satisfies Record<string, Person>;

const P = DEMO_PEOPLE;
export const DEMO_CTX: VerbiContext = { privacy: "private", audio: "earphones", guardian: P.wajih, frozen: false };

export type DemoEntry = { id: string; title: string; view: VerbiView; ctx: VerbiContext };

const open: VerbiContext = { ...DEMO_CTX, privacy: "open", audio: "speaker" };
const pay = { screen: "confirm", payee: P.ali, amount: 5000 } as const;
const scam = { screen: "guard", reasons: [enCoreLib.risk.newPayee, enCoreLib.risk.onCall] } as const;
const quote = "Congratulations! You have won Rs 25,000 from BISP. Send Rs 500 fee to 0300-1234567 today to receive it. Do not tell anyone.";

const entries: [string, string, VerbiView, VerbiContext?][] = [
  ["b1-language", "B1 Onboarding: language", { screen: "onboarding", step: "language" }, { ...DEMO_CTX, guardian: null }],
  ["b1-reader", "B1 Onboarding: screen reader", { screen: "onboarding", step: "reader" }, { ...DEMO_CTX, guardian: null }],
  ["b1-welcome", "B1 Onboarding: welcome", { screen: "onboarding", step: "welcome" }, { ...DEMO_CTX, guardian: null }],
  ["b1-listen", "B1 Onboarding: how to hear private things", { screen: "onboarding", step: "listen" }, { ...DEMO_CTX, guardian: null }],
  ["b1-passkey", "B1 Onboarding: passkey", { screen: "onboarding", step: "passkey", status: "idle" }, { ...DEMO_CTX, guardian: null }],
  ["b1-passkey-creating", "B1 Onboarding: passkey, OS prompt", { screen: "onboarding", step: "passkey", status: "creating" }],
  ["b1-passkey-done", "B1 Onboarding: passkey saved", { screen: "onboarding", step: "passkey", status: "done" }],
  ["b1-passkey-failed", "B1 Onboarding: passkey failed", { screen: "onboarding", step: "passkey", status: "failed" }],
  ["b1-guardian", "B1 Onboarding: add a guardian", { screen: "onboarding", step: "guardian", pairing: "choose" }, { ...DEMO_CTX, guardian: null }],
  ["b1-guardian-qr", "B1 Onboarding: pair by QR", { screen: "onboarding", step: "guardian", pairing: "qr", code: "472915", qrSrc: pairQr?.src }],
  ["b1-guardian-code", "B1 Onboarding: pair by code", { screen: "onboarding", step: "guardian", pairing: "code", code: "472915" }],
  ["b1-guardian-paired", "B1 Onboarding: guardian paired", { screen: "onboarding", step: "guardian", pairing: "paired" }],
  ["b1-sounds", "B1 Onboarding: sound legend", { screen: "onboarding", step: "sounds" }],

  ["b2-idle", "B2 Home: idle", { screen: "home", phase: "idle" }],
  ["b2-listening", "B2 Home: listening", { screen: "home", phase: "listening" }],
  ["b2-thinking", "B2 Home: thinking", { screen: "home", phase: "thinking" }],
  ["b2-speaking", "B2 Home: speaking", { screen: "home", phase: "speaking" }],
  ["b2-error", "B2 Home: didn't catch that", { screen: "home", phase: "error" }],
  ["b2-quiet", "B2 Home: Quiet mode, no guardian", { screen: "home", phase: "idle" }, { ...DEMO_CTX, privacy: "quiet", audio: "vibration", guardian: null }],

  ["b3-readback", "B3 Confirm: read-back", { ...pay, state: "readback" }],
  ["b3-ready", "B3 Confirm: ready to hold", { ...pay, state: "ready" }],
  ["b3-ready-open", "B3 Confirm: Open mode", { ...pay, state: "ready" }, open],
  ["b3-mismatch", "B3 Confirm: name mismatch", { screen: "confirm", payee: P.zahidTraders, amount: 3000, state: "mismatch", said: P.zahidSaid }],
  ["b3-cooldown", "B3 Confirm: cancel window", { ...pay, state: "cooldown", secondsLeft: 8 }],
  ["b3-signing", "B3 Confirm: signing", { ...pay, state: "signing" }],
  ["b3-success", "B3 Confirm: receipt", { ...pay, state: "success" }],
  ["b3-success-open", "B3 Confirm: receipt, Open mode", { screen: "confirm", payee: P.lesco, amount: 11270, state: "success" }, open],
  ["b3-failed", "B3 Confirm: not sent", { ...pay, state: "failed", reason: "The payment changed after you signed, so the bank refused it." }],
  ["b3-cancelled", "B3 Confirm: cancelled", { ...pay, state: "cancelled" }],

  ["b5-asking", "B5 Guard: asking", { ...scam, state: "asking" }],
  ["b5-waiting", "B5 Guard: waiting for guardian", { ...scam, state: "waiting", secondsLeft: 24 }],
  ["b5-waiting-long", "B5 Guard: still waiting", { ...scam, state: "waiting", secondsLeft: 0 }],
  ["b5-blocked", "B5 Guard: blocked", { ...scam, state: "blocked" }],
  ["b5-allowed", "B5 Guard: allowed", { ...scam, state: "allowed" }],

  ["b6-menu-1", "B6 Menu: page 1", { screen: "menu" }],
  ["b6-menu-2", "B6 Menu: page 2", { screen: "menu", page: 1 }],
  ["b6-menu-3", "B6 Menu: page 3", { screen: "menu", page: 2 }],

  ["b7-input", "B7 Scam X-ray: input", { screen: "scam", state: "input" }],
  ["b7-listening", "B7 Scam X-ray: hearing a voice note", { screen: "scam", state: "listening" }],
  ["b7-analysing", "B7 Scam X-ray: checking", { screen: "scam", state: "analysing" }],
  ["b7-scam", "B7 Scam X-ray: scam", { screen: "scam", state: "verdict", verdict: "scam", quote, reasons: [enCoreLib.scamReasons.aid, enCoreLib.scamReasons.secrecy] }],
  ["b7-scam-open", "B7 Scam X-ray: scam, Open mode", { screen: "scam", state: "verdict", verdict: "scam", quote, reasons: [enCoreLib.scamReasons.aid, enCoreLib.scamReasons.secrecy] }, open],
  ["b7-suspicious", "B7 Scam X-ray: suspicious", { screen: "scam", state: "verdict", verdict: "suspicious", quote: "Your account will be blocked today. Call this number now.", reasons: [enCoreLib.scamReasons.urgency] }],
  ["b7-ok", "B7 Scam X-ray: no scam signs", { screen: "scam", state: "verdict", verdict: "ok", quote: "Ammi, I will come home at 7. Wajih", reasons: [] }],

  ["b8-settings-1", "B8 Settings: page 1", { screen: "settings", rate: "normal", detail: "short", cameraTone: true, ear: false }],
  ["b8-settings-2", "B8 Settings: page 2", { screen: "settings", rate: "normal", detail: "short", cameraTone: true, ear: false, page: 1 }],
  ["b8-settings-3", "B8 Settings: page 3", { screen: "settings", rate: "normal", detail: "short", cameraTone: true, ear: false, page: 2 }],

  ["b9-frozen", "B9 Frozen", { screen: "frozen", kind: "frozen" }, { ...DEMO_CTX, frozen: true }],
  ["b9-locked", "B9 Locked", { screen: "frozen", kind: "locked" }],

  ["amount", "Amount: count it like cash", { screen: "amount", payee: P.ali }],
  ["amount-open", "Amount: Open mode", { screen: "amount", payee: P.ali }, open],
];

export const DEMO: DemoEntry[] = entries.map(([id, title, view, ctx = DEMO_CTX]) => ({ id, title, view, ctx }));
