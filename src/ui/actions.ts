// One fixed identity per action: icon + colour + sound, everywhere (docs/DESIGN.md §2.3).
import {
  AudioLines,
  CircleHelp,
  History,
  MessageSquareWarning,
  ReceiptText,
  Repeat,
  ScanLine,
  Send,
  Settings2,
  Snowflake,
  Wallet,
  X,
  type LucideIcon,
} from "lucide-react";
import { en } from "@/lib/i18n/en";
import type { EarconName } from "@/verbi/audio/earcons";

export type ActionKey = keyof typeof en.actions;

/** Tile background classes, spelled out so Tailwind can see them. */
export const TILE = {
  talk: "bg-signal",
  balance: "bg-act-balance",
  recent: "bg-act-recent",
  send: "bg-act-send",
  bill: "bg-act-bill",
  scan: "bg-act-scan",
  neutral: "bg-act-neutral",
} as const;

export type Tone = keyof typeof TILE;

export type ActionIdentity = { icon: LucideIcon; label: string; tone: Tone; earcon: EarconName };

export const ACTIONS: Record<ActionKey, ActionIdentity> = {
  talk: { icon: AudioLines, label: en.actions.talk, tone: "talk", earcon: "listenStart" },
  balance: { icon: Wallet, label: en.actions.balance, tone: "balance", earcon: "balance" },
  recent: { icon: History, label: en.actions.recent, tone: "recent", earcon: "recent" },
  send: { icon: Send, label: en.actions.send, tone: "send", earcon: "send" },
  bill: { icon: ReceiptText, label: en.actions.bill, tone: "bill", earcon: "bill" },
  scan: { icon: ScanLine, label: en.actions.scan, tone: "scan", earcon: "scan" },
  check: { icon: MessageSquareWarning, label: en.actions.check, tone: "neutral", earcon: "check" },
  freeze: { icon: Snowflake, label: en.actions.freeze, tone: "neutral", earcon: "freeze" },
  settings: { icon: Settings2, label: en.actions.settings, tone: "neutral", earcon: "neutral" },
  help: { icon: CircleHelp, label: en.actions.help, tone: "neutral", earcon: "neutral" },
  repeat: { icon: Repeat, label: en.actions.repeat, tone: "neutral", earcon: "neutral" },
  cancel: { icon: X, label: en.actions.cancel, tone: "neutral", earcon: "neutral" },
};
