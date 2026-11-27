// Every user-facing string lives here. ur.ts will be typed as `Strings` so both stay in sync.
import { APP_NAME, BANK_NAME } from "@/config/app";
import { formatPkr } from "@/lib/money";

const rs = (n: number) => formatPkr(Math.abs(n)); // the sign is drawn separately

export const en = {
  appName: APP_NAME,
  bankName: BANK_NAME,
  bank: {
    openVerbi: `${APP_NAME}: talk to your bank`,
    balance: "Available balance",
    transactions: "Transactions",
  },
  verbi: {
    surfaceLabel: `${APP_NAME} voice assistant. Hold anywhere to talk.`,
    holdToTalk: "Hold anywhere to talk",
    confirmPayment: "Confirm payment?",
  },
  guardian: {
    title: "Family Guard",
    call: "Call",
    block: "Block",
    allow: "Allow",
  },
  console: {
    title: "Presenter console",
  },
  placeholder: "Coming soon",

  /** Shared components in src/ui (docs/DESIGN.md §4). */
  actions: {
    talk: "Talk",
    balance: "Balance",
    recent: "Recent",
    send: "Send money",
    bill: "Pay bill",
    scan: "Scan",
    check: "Check a message",
    freeze: "Freeze",
    settings: "Settings",
    help: "Help",
    repeat: "Say again",
    cancel: "Cancel",
  },
  money: {
    /** Visible amount: "Rs 5,000". */
    rs,
    spokenGrouped: (n: number) => `${Math.abs(n).toLocaleString("en-PK")} rupees`,
    srIn: (n: number) => `${Math.abs(n).toLocaleString("en-PK")} rupees in`,
    srOut: (n: number) => `${Math.abs(n).toLocaleString("en-PK")} rupees out`,
  },
  notes: {
    name: (value: number) => `${value} rupee note`,
    count: (value: number, count: number) => `${count} × ${value} rupee notes`,
  },
  cash: {
    empty: "Tap a note to count",
    smaller: "Smaller notes",
    fewer: "Hide smaller notes",
    takeAway: "Take one away",
    done: "Done",
    hiddenTotal: "Total is spoken, not shown",
    total: "Total",
    srTotal: (n: number) => `Total ${n} rupees`,
    added: (note: number, total: number) => `Plus ${note}. ${total} rupees.`,
    removed: (total: number) => (total ? `${total} rupees.` : "Nothing counted."),
  },
  thumbprint: {
    idle: "Hold your thumb here",
    holding: "Keep holding",
    armed: "Press again to sign",
    done: "Signed",
    cancelled: "Cancelled",
    disabled: "Listen first",
    letGo: "Let go to cancel",
    instructions: "Keep your thumb down for a moment. With a keyboard, hold Space, or press Enter twice.",
    screenReader: "Double-tap twice to sign, or double-tap and hold.",
  },
  status: {
    privacy: { private: "Private", quiet: "Quiet", open: "Open" },
    audio: { earphones: "Earphones", phone: "Phone at ear", speaker: "Speaker", vibration: "Vibration only" },
    guardianOn: (name: string) => `${name} is watching`,
    frozen: "Transfers frozen",
    summary: (privacy: string, audio: string, guardian?: string, frozen?: boolean) =>
      [
        `Privacy mode ${privacy.toLowerCase()}`,
        `sound through ${audio.toLowerCase()}`,
        guardian ? `${guardian} watches over big transfers` : "",
        frozen ? "transfers are frozen" : "",
      ]
        .filter(Boolean)
        .join(", ") + ".",
  },
};

export type Strings = typeof en;
