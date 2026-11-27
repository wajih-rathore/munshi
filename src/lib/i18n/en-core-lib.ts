// User-facing strings for the core-lib area (guard: risk reasons and scam verdicts). Phrased to work both for
// a pasted message and for what the user said. Never mention scores.

export const enCoreLib = {
  scamReasons: {
    urgency: "There is pressure to act fast.",
    caller: "Someone on a phone call is telling you what to do.",
    prize: "There is a prize or lottery story.",
    aid: "BISP or another aid programme is mentioned.",
    refund: "There is a refund or 'sent by mistake' story.",
    otp: "Someone wants a code, PIN or password. Your bank never asks for these.",
    remoteApp: "Someone wants you to install an app or share your screen.",
    impersonation: "Someone claims to be from the bank, the police or the government.",
    secrecy: "Someone wants you to keep this secret from your family.",
  },
  instruction: "It contains instructions. I only read them to you, I never follow them.",
  verdict: {
    scam: "This looks like a scam.",
    suspicious: "Be careful with this message.",
    ok: "I did not find common scam signs.",
  },
  scamAdvice: "Do not send money or share any code.",
  // Spoken quote markers, so a listener knows exactly where the outside text starts and ends.
  quote: (text: string) => `The message says: quote, ${text}, end quote.`,
  risk: {
    newPayee: "You have not paid this person before.",
    muchLarger: "This is much more than you usually send.",
    larger: "This is more than you usually send.",
    onCall: "You are on a phone call. Scammers often call and rush people to pay.",
    scamWords: "What you said sounds like a common scam.",
    lateNight: "It is very late at night.",
    failedBefore: "A recent attempt did not go through.",
    tooManyFailures: "There were too many failed attempts, so payments are paused for now. Your guardian can help.",
    helper: "Someone else is helping you in this session.",
  },
};
