// Every user-facing string lives here. ur.ts will be typed as `Strings` so both stay in sync.
import { APP_NAME, BANK_NAME } from "@/config/app";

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
};

export type Strings = typeof en;
