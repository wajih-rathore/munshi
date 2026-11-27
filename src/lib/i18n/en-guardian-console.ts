// User-facing strings for Family Guard (C1/C2, the guardian's phone) and the presenter console (D1-D4).
import { APP_NAME } from "@/config/app";

export const enGuardian = {
  docTitle: "Family Guard",
  header: (who: string) => `Family Guard · ${who}`,
  live: "Live",
  offline: "Offline",
  demo: "Demo",
  demoDriver: "Demo driver",

  // C2 home
  linked: (fullName: string, bank: string) => `${fullName} · ${bank}`,
  status: "Watching over big transfers",
  turnOn: "Turn on alerts",
  turnOnHint: "So this phone rings and buzzes when she needs you.",
  alertsOn: "Alerts are on. Keep this page open.",
  recent: "Recent protected events",
  noneYet: (who: string) => `Nothing yet. You get an alert when ${who} tries a big transfer that looks risky.`,
  outcome: { blocked: "Blocked", allowed: "Allowed", expired: "Ended" },

  // C1 alert
  alertTitle: "Unusual transfer",
  tryingToSend: (who: string) => `${who} is trying to send`,
  newPayee: (title: string) => `New payee: ${title}`,
  toPayee: (title: string) => `To ${title}`,
  accountEnding: "account ending",
  reasons: {
    large: "Large amount",
    onCall: "Right after a phone call",
    scam: "Scam phrases heard",
    lateNight: "Late at night",
    failedBefore: "A recent attempt failed",
    helper: "Someone else is helping her",
  },
  paused: "Her transfer is paused until you decide.",
  sendFailed: "Your answer did not reach the bank. Try again.",
  block: "Block transfer",
  call: (who: string) => `Call ${who}`,
  holdToAllow: "Hold to allow",
  outcomeTitle: { blocked: "Blocked.", allowed: "Allowed.", expired: "Request ended." },
  outcomeDetail: {
    blocked: (who: string) => `${who} has been told. No money moved.`,
    allowed: (who: string) => `${who} still has to hold her thumb and use her fingerprint.`,
    expired: (who: string) => `${who}'s transfer is no longer waiting for you.`,
  },
  back: "Back to home",
  // A lock screen is public: never an amount or a payee name here.
  notifyBody: (who: string) => `${who} is trying to send a large amount. Tap to check.`,

  dev: { simulate: "Simulate alert", expire: "Simulate expiry" },
};

export const enConsole = {
  docTitle: "Presenter console",
  title: `${APP_NAME} live demo`,
  live: "LIVE",
  waiting: "WAITING",
  offline: "Server not reachable",
  fixture: "DEMO DATA",
  attacksBlocked: (blocked: number, run: number) => `Attacks blocked ${blocked} of ${run}`,
  reset: "Reset demo",
  resetFailed: "Reset failed. Try again",
  showLedger: "Show ledger",
  showRequests: "Show bank requests",

  bystander: "What a bystander sees",
  bystanderSr: (word: string) => `Her phone screen: black, showing only “${word}”.`,
  hears: "What she hears",
  mirrorNote: "Demo-only mirror. Never sent to the bank.",
  quiet: "Quiet. Captions appear when she or Munshi speaks.",
  speakers: { user: "Ammi", verbi: APP_NAME },

  bankReceived: "What the bank received",
  noRequests: "No requests yet",
  audio: (received: boolean) => `Audio received: ${received ? "yes" : "none"}`,
  transcript: (received: boolean) => `Transcript received: ${received ? "yes" : "none"}`,
  ledger: "Ledger (simulated)",
  ledgerEmpty: "Ledger unavailable",

  attacksLabel: "Attacks",
  attacks: {
    voice: "Cloned voice",
    tamper: "Tamper amount",
    replay: "Replay approval",
    memo: "Injected memo",
    scamcall: "Scam call",
  },
  notRun: "Not run yet",
  running: "Running",
  blocked: "Blocked",
  passed: "Passed",
  runFailed: "Could not run. Try again.",

  // Words on the black screen, by Verbi state (docs/DESIGN.md B2/B3); a mirror event may send its own word.
  screenWords: {
    idle: "Hold anywhere to talk",
    listening: "Listening",
    thinking: "Thinking",
    speaking: "Speaking",
    camera: "Point the camera",
    confirm: "Confirm payment?",
    holding: "Keep holding",
    done: "Done",
    failed: "Not sent",
    paused: "Waiting for your guardian",
  },
  earcons: {
    listenStart: "Listening",
    listenStop: "Stopped",
    understood: "Got it",
    notUnderstood: "Didn't catch",
    warning: "Warning",
    success: "Done",
    failure: "Failed",
    cancelled: "Cancelled",
    tick: "Tick",
    locked: "Locked",
    guardianAlert: "Guardian alerted",
  } as Record<string, string>,
};
