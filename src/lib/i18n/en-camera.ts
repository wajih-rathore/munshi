// Spoken camera guidance (the screen passes these to TTS). Keys are GuidanceState values from verbi/camera/guidance.ts.
import type { GuidanceState } from "@/verbi/camera/guidance";

export const enCamera: { guidance: Record<GuidanceState, string> } = {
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
  },
};
