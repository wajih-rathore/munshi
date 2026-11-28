// Camera strings (B4). Guidance keys are GuidanceState values from verbi/camera/guidance.ts.
// On screen: state words only. Names and amounts appear only in the spoken read-backs (docs/DESIGN.md §1).
import type { GuidanceState } from "@/verbi/camera/guidance";

export const enCamera = {
  title: "Camera",
  modeGroup: "Scan mode",
  modes: { bill: "Bill", note: "Note", qr: "QR" },
  /** Spoken when the screen opens or the mode changes. */
  intro: {
    bill: "Hold the bill in front of the camera. I will guide you.",
    note: "Hold the note in front of the camera, then tap Read note.",
    qr: "Point the camera at the QR code.",
  },
  /** Added to the bill and QR intros when the camera tone is on. */
  toneHint: "The beeps get faster as it lines up. A steady tone means hold still.",
  /** QR mode: spoken when the steady tone ran about 4 s and no code decoded. */
  qrCloser: "Move a little closer to the code.",
  guidance: {
    searching: "Hold the bill in front of the camera.",
    "move left": "Move the phone a little to the left.",
    "move right": "Move the phone a little to the right.",
    "move up": "Move the phone up a little.",
    "move down": "Move the phone down a little.",
    "move back": "Move the phone back a little.",
    "move closer": "Move the phone closer.",
    "hold still": "Hold still.",
    captured: "Got it.",
  } satisfies Record<GuidanceState, string>,
  aim: { note: "Hold the note inside the frame.", qr: "Point at the QR code." },
  opening: "Opening the camera",
  reading: "Reading",
  closer: "Let me look more closely",
  done: { bill: "Bill read", note: "Note found", qr: "Code read" },
  readBack: {
    bill: (biller: string, month: string, amount: string, due: string) =>
      `This is your ${biller} bill for ${month}. ${amount} to pay, by ${due}.`,
    note: (amount: string) => `This note is ${amount}.`,
    qr: (name: string) => `This code is for ${name}.`,
    qrAmount: (name: string, amount: string) => `This code is for ${name}, ${amount}.`,
    qrNoName: "This code has no name on it.",
  },
  /** Spoken after a payable read-back: what to do next. */
  payHint: { bill: "To pay it, press Pay this bill.", qr: "To pay, press Pay." },
  failed: {
    deniedBlocked: "The camera is blocked for this site. Tap the icon next to the address bar, then Permissions, then Camera, then Allow. Then try again.",
    deniedPhone: "Your phone is not letting Chrome use the camera. Open Settings, then Apps, then Chrome, then Permissions, then Camera, then Allow. Then try again.",
    camera: "The camera did not open. Try again.",
    offline: "The camera tools did not load. Check the internet, then try again.",
    bill: "I could not read this bill. Hold it flat in good light, then try again.",
    note: "I could not see a note. Hold it flat and closer, then try again.",
    qr: "This is not a payment code. Nothing was paid.",
  },
  buttons: {
    pay: { bill: "Pay this bill", qr: "Pay" },
    readNote: "Read note",
    again: "Scan again",
    noteAgain: "Read another note",
    sayAgain: "Say again",
    tryAgain: "Try again",
    cancel: "Cancel",
    light: "Light",
  },
};
