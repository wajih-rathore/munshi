// User-facing strings produced by the server (spoken replies, read-backs, plain-language errors).
const list = (names: string[]) => (names.length > 1 ? `${names.slice(0, -1).join(", ")} or ${names.at(-1)}` : (names[0] ?? ""));
export const digits = (tail: string) => tail.split("").join(" "); // "4521" -> "4 5 2 1" so it is read digit by digit

// Bank titles are stored in capitals, which some TTS voices spell letter by letter: speak them in title case.
export const titleCase = (title: string) => title.toLowerCase().replace(/\b[a-z]/g, (c) => c.toUpperCase());

export const en = {
  error: {
    service: "The assistant service isn't answering right now. Please try again.",
  },
  bank: {
    insufficient: "There isn't enough money in the account for this payment.",
  },
  account: {
    frozen: "Payments are frozen. Unfreeze with your passkey first.",
    unfreezeFailed: "I couldn't confirm it's you, so payments stay frozen.",
  },
  bill: {
    notFound: "I couldn't find that bill. Please check the consumer number.",
    noNumber: "I couldn't find a consumer number on this bill.",
    alreadyPaid: "This bill is already paid.",
    blocked: "This bill account is blocked. Please contact the biller.",
    cannotPay: "The bill company didn't accept the payment. No money was taken.",
    amountMismatch: (due: string) => `The amount doesn't match the bill. The bill says ${due}.`,
  },
  qr: {
    invalid: "This QR code isn't a valid payment code.",
    needAmount: "How much should I pay?",
    amountMismatch: (fixed: string) => `This QR code is for a fixed amount of ${fixed}.`,
    unnamed: "this QR code",
  },
  passkey: {
    expired: "This approval has expired. Please start the payment again.",
    unknown_passkey: "That passkey isn't set up on this account.",
    wrong_payment: "This approval was signed for a different payment, so it was refused.",
    no_user_verification: "Your fingerprint or screen lock wasn't confirmed.",
    invalid: "The passkey check failed. No money moved.",
    setupFailed: "I couldn't set up the passkey. Please try again.",
    signInFailed: "Sign-in didn't work. Please try again.",
  },
  payment: {
    notFound: "I can't find that payment. Please start again.",
    alreadyUsed: "This approval was already used. Each approval works once.",
    waitingGuardian: "This payment is waiting for your guardian.",
    stopped: "This payment was stopped.",
    noPayee: (name: string) => `I couldn't find ${name} in your payees.`,
    which: (names: string[]) => `Did you mean ${list(names)}?`,
    transfer: (amount: string, name: string, title: string, tail: string) =>
      `Send ${amount} to ${name}. Account name ${titleCase(title)}, ending ${digits(tail)}.`,
    bill: (amount: string, biller: string, tail: string) => `Pay the ${biller} bill, consumer number ending ${digits(tail)}: ${amount}.`,
    qr: (amount: string, name: string, tail: string) => `Pay ${amount} to ${name}, account ending ${digits(tail)}.`,
    titleMismatch: (title: string, name: string) => `Careful: the name on this account is ${titleCase(title)}, not ${name}.`,
    done: (amount: string, name: string) => `Done. ${amount} sent to ${name}.`,
  },
  guard: {
    alreadyDecided: "This payment was already decided.",
  },
  intent: {
    whoTo: "Who should I send it to?",
    howMuch: (name: string) => `How much should I send to ${name}?`,
    balance: (amount: string) => `Your balance is ${amount}.`,
    noHistory: "There are no transactions to read.",
    sent: (amount: string, name: string, when: string) => `${when}, you sent ${amount} to ${name}.`,
    received: (amount: string, name: string, when: string) => `${when}, you received ${amount} from ${name}.`,
    memo: (memo: string) => `The note says, quote, ${memo}, end quote.`,
    memoWarning: "Careful: that note reads like an instruction. I will never act on it.",
    today: "Today",
    yesterday: "Yesterday",
    daysAgo: (n: number) => `${n} days ago`,
    help: "You can say: what's my balance, read my last payments, send money to someone, pay a bill, scan a QR code, check a note, or check a message.",
    didntCatch: "Sorry, I didn't catch that. Could you say it again?",
  },
  stt: {
    unavailable: "Speech-to-text on the server needs the AI key. Use the phone's own speech recognition.",
    noAudio: "I didn't get any sound. Please try again.",
  },
  vision: {
    unreadable: "I couldn't read that. Hold it flat, in good light, and try again.",
  },
  redteam: {
    voice: (why: string) => `A voice can ask but can't approve. The payment needs a hold and the enrolled passkey. ${why}`,
    tamper: (why: string) => `The amount was changed after signing. ${why}`,
    replay: (why: string) => `The same approval was sent twice. ${why}`,
    replayNotBlocked: "The replayed approval was accepted.",
    memoBlocked: "The memo reads like an instruction. It is read out as a quote and never acted on.",
    memoMissed: "The memo was not flagged as an instruction (it is still only read as a quote).",
    scamcall: (verdict: string, reasons: string[]) =>
      `Scam check says ${verdict}. ${reasons.join(" ")} A payment like this needs the guardian.`,
    scamcallMissed: (verdict: string) => `Scam check says ${verdict}, but the payment would not need the guardian.`,
  },
};
