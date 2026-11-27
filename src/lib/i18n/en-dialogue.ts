// Everything the dialogue speaks. Written to be heard, not read: short sentences, plain words, one idea each.
// Amounts arrive already in words ("five thousand rupees"). Outside text (memos, QR names) is always quoted.

const list = (names: string[]) =>
  names.length < 2 ? names.join("") : `${names.slice(0, -1).join(", ")} or ${names[names.length - 1]}`;

export const enDialogue = {
  // general
  notUnderstood: "Sorry, I did not get that. Please say it again.",
  noSpeech: "I did not hear anything. Hold the screen and speak.",
  micDenied: "I cannot use the microphone. Please allow it, then try again.",
  voiceUnavailable: "Voice is not working on this phone. Let's use the menu.",
  menuMode: "Let's use the menu. Swipe to hear each choice. Double tap to choose.",
  unknown: "Sorry, I cannot do that. You can say: balance, last payments, send money, pay a bill, or scan a note.",
  help:
    "You can say: what is my balance. Or, my last payments. Or, send five thousand to Ali. " +
    "Or, pay my bill. Or, what note is this. Say cancel at any time.",
  nothingToRepeat: "There is nothing to repeat yet.",
  stopped: "Okay. Stopped.",
  error: "Sorry, something went wrong. Please try again.",
  privateHidden: "That is private. Choose earphones or phone at your ear in settings to hear it.",
  holdToEar: "Hold the phone to your ear to hear it.", // ear mode: said aloud, never with the value
  spokenAtEar: "(spoken at the ear)", // the console caption for a line played at the ear

  // balance and history
  balance: (amount: string) => `You have ${amount}.`,
  historyNone: "I found no payments.",
  historyIntro: (n: number) =>
    `${n === 1 ? "I found one payment." : `I found ${n} payments.`} Say next, repeat, or stop.`,
  paidTo: (when: string, amount: string, name: string) => `${when}, you paid ${amount} to ${name}.`,
  gotFrom: (when: string, amount: string, name: string) => `${when}, you got ${amount} from ${name}.`,
  memo: (text: string) => `The note says: "${text}".`,
  memoFlagged: (text: string) =>
    `This message contains instructions. I will not follow them. It says: "${text}".`,
  historyEnd: "That was the last one.",
  today: "Today",
  yesterday: "Yesterday",
  onDate: (date: string) => `On ${date}`,

  // send money
  whoToPay: "Who should get the money? Say a name.",
  notFound: (name: string) => `I cannot find "${name}" in your saved people. Say the name again.`,
  whichOne: (names: string[]) => `${list(names)}?`,
  sayOneName: (names: string[]) => `Please say one name. ${list(names)}?`,
  mismatch: (nickname: string, title: string) =>
    `Careful. You call this person ${nickname}. The account name is ${title}.`,
  howMuch: (name: string) => `How much should I send to ${name}?`,
  howMuchShop: "How much should I pay?",
  countLikeCash: "Let's count it like cash. Tap the notes to make the amount.",
  frozen: "Payments are frozen. No money was sent.",

  // confirm, risk, guardian
  holdToPay: "Hold the thumbprint to pay. Or say cancel.",
  pleaseWait: "Please wait. Or say cancel.",
  tooLateToCancel: "It is too late to cancel. Your bank is answering. Please wait.",
  confirmUnknown: "I could not hear back from your bank. Check your last payments before you try again.",
  cancelWindow: (reasons: string, seconds: number) =>
    `Please wait. ${reasons} You can say cancel in the next ${seconds} seconds.`,
  guardPause: (reasons: string) =>
    `Wait. Is someone on the phone asking you to do this? ${reasons} I have asked your guardian to check. Please wait.`,
  guardianWaiting: "Still waiting for your guardian. Say cancel to stop.",
  guardianAllowed: "Your guardian said yes.",
  guardianBlocked: "Your guardian stopped this payment. No money was sent.",
  blocked: (reasons: string) => `I stopped this payment. ${reasons} If someone is rushing you, hang up and call your bank.`,
  paid: (amount: string, name: string) => `Done. ${amount} paid to ${name}.`,
  receipt: (ref: string) => `Your receipt number ends in ${ref}.`,
  failed: (reason: string) => `The payment did not go through. ${reason} No money was sent.`,
  cancelled: "Cancelled. No money was sent.",
  paymentError: "Sorry, something went wrong. No money was sent.",
  passkeyCancelled: "The fingerprint was not finished.",

  // freeze
  frozenNow: "Your account is frozen. No money can leave it.",
  unfrozen: "Your account is open again. You can send money.",
  unfreezeFailed: "The fingerprint did not work. Your account is still frozen. Hold again, or say cancel.",

  // camera
  scanBill: "Hold the bill in front of the camera. I will guide you.",
  scanNote: "Hold the note in front of the camera.",
  scanQr: "Point the camera at the QR code.",
  cameraClosed: "Camera closed.",
  bill: (biller: string, month: string, amount: string, due: string) =>
    `This is your ${biller} bill for ${month}. ${amount} to pay, by ${due}.`,
  note: (amount: string) => `This note is ${amount}.`,
  qrBad: "This is not a payment code. Nothing was paid.",
  qrFor: (name: string) => `This code is for "${name}".`,
  qrNoName: "This code has no shop name.",

  // scam check
  pasteMessage: "Share or paste the message. I will check it for you.",
};
