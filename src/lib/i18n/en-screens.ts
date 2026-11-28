// User-facing strings for the Verbi screens (B1–B9, owner: screens-verbi). `arrive` lines are spoken when a
// screen opens: one short sentence, then what you can do (docs/08 principle 1). Never a payee name or amount.
import { APP_NAME } from "@/config/app";

const digits = (code: string) => code.split("").join(" "); // "472915" -> "4 7 2 9 1 5", read one by one

export const enScreens = {
  common: {
    cancel: "Cancel",
    done: "Done",
    back: "Back",
    skip: "Skip",
    next: "Next",
    previous: "Previous",
    continue: "Continue",
    sayAgain: "Say again",
    menu: "Menu",
    nothingLeft: "Nothing left your account",
    page: (n: number, of: number) => `Page ${n} of ${of}`,
    step: (n: number, of: number) => `Step ${n} of ${of}`,
    seconds: (n: number) => `${n} ${n === 1 ? "second" : "seconds"}`,
  },

  // One word per audio route for the one-row status strip; the full sentence is its label and is spoken on touch.
  strip: { audio: { earphones: "Earphones", phone: "Phone", speaker: "Speaker", vibration: "Vibrate" } },

  onboarding: {
    // Asked before a language is known, so it is written and spoken in both (one line each, each in its own voice).
    language: {
      title: "Language\nزبان", // one line each
      english: "English",
      urdu: "اردو",
      arrive:
        "Choose your language. Touch a choice to hear it. Touch it again to pick it.\n" +
        "اپنی زبان چنیں۔ سننے کے لیے چھوئیں۔ چننے کے لیے دوبارہ چھوئیں۔",
    },
    // Yes: Munshi stops speaking its own screens and controls, and its answers go to the screen reader.
    reader: {
      title: "Do you use TalkBack or another screen reader?",
      yes: "Yes",
      no: "No",
      arrive: "Do you use TalkBack or another screen reader? Touch a choice to hear it. Touch it again to pick it.",
    },
    welcome: {
      title: `Welcome to ${APP_NAME}`,
      hint: "Hold anywhere to start",
      arrive: `Welcome to ${APP_NAME}. I help you bank by voice. Press and hold anywhere on the screen to start.`,
    },
    listen: {
      title: "How should I tell you private things?",
      earphones: "Earphones",
      phone: "Phone at my ear",
      vibration: "Vibration only",
      arrive: "How should I tell you private things, like your balance? Touch a choice to hear it. Touch it again to pick it.",
    },
    passkey: {
      title: "Your thumb is your signature",
      idle: "Hold your thumb here",
      creating: "Use your fingerprint",
      done: "Saved",
      failed: "That did not work",
      again: "Hold again",
      arrive: "Now make your signature. Hold your thumb on the screen. Then your phone asks for your fingerprint.",
    },
    guardian: {
      title: "Add someone you trust",
      qr: "Show a code to scan",
      code: "Say a number",
      qrTitle: "Ask them to scan this",
      codeTitle: "Tell them this number",
      qrAlt: "Pairing code to scan",
      arrive: "Add someone you trust, like your son or daughter. They get a message if a big payment looks wrong.",
      arriveQr: "Ask them to open Family Guard on their phone and scan your screen.",
      arriveCode: (code: string) => `Tell them this number: ${digits(code)}.`,
      arrivePaired: (name: string) => `${name} will watch over big payments.`,
    },
    sounds: {
      title: "Learn the sounds",
      play: "Play the sounds",
      again: "Play again",
      finish: "Finish",
      done: "Done",
      careful: "Careful",
      stopped: "Stopped",
      notUnderstood: "Didn't catch that",
      frozen: "Transfers frozen",
      family: "Family alert",
      arrive: "Each sound has its own buzz, so you can feel what happened. Press play to hear them.",
    },
  },

  home: {
    title: APP_NAME,
    surface: `Talk to ${APP_NAME}. Hold, or tap once, then speak.`,
    talk: "Talk", // the surface's name in screen-reader mode: double-tap to start listening, again to stop
    word: { listening: "Listening", thinking: "Thinking", speaking: "Speaking", error: "Didn't catch that" },
    hint: {
      idle: "Hold anywhere to talk",
      listening: "Let go when you finish",
      thinking: "Hold anywhere to talk",
      speaking: "Hold to interrupt",
      error: "Hold and say it again",
      frozen: "Hold to talk to unfreeze",
    },
    arrive: "Hold anywhere and speak. Swipe for the menu.",
  },

  confirm: {
    title: "Confirm payment?",
    mismatch: "Name doesn't match",
    cooldown: "Wait before paying",
    cooldownHint: "Swipe down to cancel",
    signing: "Use your fingerprint",
    sent: "Sent",
    notSent: "Not sent",
    cancelled: "Cancelled",
    arrive: {
      ready: "Hold your thumb on the screen to pay. Let go to stop.",
      mismatch: "Careful. The name on the account is different.",
      cooldown: "Take a moment before paying. You can cancel at any time.",
      signing: "Now use your fingerprint.",
      cancelled: "Cancelled. Nothing was sent.",
    },
  },

  guard: {
    question: "Is someone on the phone asking you to do this?",
    yes: "Yes, stop it",
    no: "No, it is my choice",
    waiting: (name: string) => `Asking ${name}`,
    stillWaiting: "Still waiting. Nothing is sent until they answer.",
    blocked: (name: string) => `${name} stopped this`,
    allowed: (name: string) => `${name} said yes`,
    nobody: "your guardian",
    arrive: {
      asking: "Wait. Is someone on the phone asking you to do this? Scammers often call and rush people.",
      waiting: (name: string) => `I have asked ${name} to check this payment. Nothing is sent until they answer.`,
      blocked: (name: string) => `Blocked. ${name} stopped this. Nothing left your account.`,
      allowed: (name: string) => `${name} said yes. You can now confirm the payment.`,
    },
  },

  menu: {
    title: "Menu",
    arrive: "Menu. Touch an option to hear it. Touch it again to choose. Swipe for more.",
  },

  scam: {
    title: "Check a message",
    paste: "Paste a message",
    voiceNote: "Listen to a voice note",
    listening: "Play the voice note now",
    analysing: "Checking",
    verdict: { scam: "Looks like a scam", suspicious: "Be careful", ok: "No scam signs" },
    quote: "The message says",
    another: "Check another",
    emptyClipboard: "Nothing to paste. Copy the message first, then press Paste.",
    arrive: {
      input: "Copy a message, then press Paste. Or play a voice note near the phone.",
      listening: "Play the voice note now. I am listening.",
    },
  },

  settings: {
    title: "Settings",
    rate: { label: "Speech rate", slow: "Slow speech", normal: "Normal speech", fast: "Fast speech" },
    detail: { label: "Detail", short: "Short answers", full: "Full answers" },
    privacy: { label: "Privacy" },
    guardian: { label: "Guardian", none: "Add a guardian" },
    cameraTone: { label: "Camera tone", on: "Camera tone on", off: "Camera tone off" },
    ear: {
      label: "Hear private things at my ear",
      on: "At my ear: on",
      off: "At my ear: off",
      // the one-time check when it is turned on
      check: "Put the phone flat. You'll hear two short beeps.",
      ready: "Done. When something is private, I will ask you to hold the phone to your ear.",
      mono: "This phone has one speaker, so it cannot speak only at your ear. On this phone, use earphones to hear private things.",
      unclear: "I could not hear the beeps, so I cannot use your ear on this phone. Use earphones to hear private things. To try again, turn the volume up first.",
    },
    language: { label: "Language", value: "English" },
    screenReader: { label: "Screen reader", on: "Screen reader: on", off: "Screen reader: off" },
    /** Spoken on touch: the setting, its value, and what a second touch does. */
    spoken: (label: string, value: string) => `${label}: ${value}. Touch again to change.`,
    arrive: "Settings. Touch a setting to hear it. Touch it again to change it.",
  },

  // Ear mode: the cover shown while a private line waits for the ear, or plays there.
  ear: { hold: "Hold the phone to your ear", playing: "Speaking at your ear" },

  frozen: {
    frozen: "Transfers frozen",
    locked: "Locked",
    unfreeze: "Unfreeze",
    unlock: "Hold to unlock",
    arrive: {
      frozen: "Transfers are frozen. Nothing can leave your account. Hold anywhere and talk to unfreeze.",
      locked: "Locked. Hold your thumb on the screen to unlock.",
    },
  },

  amount: {
    title: "How much?",
    arrive: "Tap the notes to count the money, like cash. Then press Done.",
  },
};
