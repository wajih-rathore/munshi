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
  signIn: {
    title: "Sign in",
    detail: "Use your fingerprint or screen lock.",
    button: "Sign in with passkey",
    autoOpen: `Open ${APP_NAME} when I sign in`,
  },
};
