// User-facing strings for the Sahulat Bank host app (A1 home, A2 transactions, A3 sign-in).
import { APP_NAME } from "@/config/app";

export const enBank = {
  greeting: (firstName?: string) => (firstName ? `Assalam-o-alaikum, ${firstName}` : "Assalam-o-alaikum"),
  balance: "Available balance",
  hide: "Hide",
  show: "Show",
  balanceWord: " balance", // completes "Hide balance" / "Show balance" for screen readers
  hiddenBalance: "Rs ••••••",
  srHidden: "Balance hidden",
  srShown: "Balance shown", // spoken after Show, never with the amount
  verbiOn: `${APP_NAME} is on`,
  talkTitle: "Talk to your bank",
  talkDetail: `${APP_NAME} listens and reads to you`,
  quickActions: "Quick actions",
  people: "People",
  recent: "Recent activity",
  seeAll: "See all",
  transactions: "Transactions",
  home: "Home",
  today: "Today",
  yesterday: "Yesterday",
  flagged: `This message contains instructions. ${APP_NAME} will not follow them.`,
  family: {
    title: "Family Guard",
    detail: "Choose who approves risky payments",
    intro: "Someone who can see and type sets this up. Your guardian gets an alert when a payment looks risky.",
    name: "Guardian's name",
    face: "Guardian's face",
    faceOption: (n: number) => `Face ${n}`,
    phone: "Phone to call from the guardian page",
    phoneHint: "03XX XXXXXXX or +92 3XX XXXXXXX. Leave empty to skip.",
    phoneBad: "Use a Pakistani mobile number like 0300 1234567.",
    save: "Save",
    saved: "Saved",
    failed: "Could not save. Try again.",
  },
  signIn: {
    title: "Sign in",
    detail: "Use your fingerprint or screen lock.",
    button: "Sign in with passkey",
    autoOpen: `Open ${APP_NAME} when I sign in`,
  },
};
