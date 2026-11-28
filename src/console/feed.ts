// Presenter console feed: folds the polled event log (GET /api/events, docs/07) into what the three panels show.
// Pure and unit-tested. Every payload is validated here; anything malformed is skipped, never shown raw.
//
// Mirror channel (demo-only; the Verbi client posts it with POST /api/events {channel: "mirror", type, payload}):
//   caption  {speaker?: "user" | "verbi", text}       a line she said or heard
//   earcon   {name}                                    an earcon name from src/verbi/audio/earcons.ts
//   screen   {state: ScreenState, word?}               what her black screen shows (never a name or amount)
// Bank channel: the server's structured request log ({...fields, audioReceived, transcriptReceived}).
// Redteam channel: {attack, blocked, reason}.
import { z } from "zod";
import type { VerbiEvent } from "@/lib/contracts";

export const ATTACKS = ["voice", "tamper", "replay", "memo", "scamcall"] as const;
export type Attack = (typeof ATTACKS)[number];

export const SCREEN_STATES = ["idle", "listening", "thinking", "speaking", "camera", "confirm", "holding", "done", "failed", "paused"] as const;
export type ScreenState = (typeof SCREEN_STATES)[number];

const Caption = z.object({ speaker: z.enum(["user", "verbi"]).optional(), text: z.string().min(1).max(500) });
const Earcon = z.object({ name: z.string().min(1).max(40) });
const Screen = z.object({ state: z.enum(SCREEN_STATES), word: z.string().max(60).optional() });
export const AttackResult = z.object({ attack: z.enum(ATTACKS), blocked: z.boolean(), reason: z.string().max(600) });
export type AttackResult = z.infer<typeof AttackResult>;

/** GET /api/events: events with id > since, oldest first. */
export const EventsResponse = z.array(
  z.object({
    id: z.number().int(),
    ts: z.string(),
    channel: z.enum(["mirror", "guardian", "bank", "redteam"]),
    type: z.string(),
    payload: z.unknown(),
  }),
);

/** GET /api/bank/transactions (newest first), for the ledger view. */
export const LedgerResponse = z.array(
  z.object({ id: z.string(), ts: z.string(), direction: z.enum(["in", "out"]), amount: z.number(), counterparty: z.string() }),
);
export type LedgerRow = z.infer<typeof LedgerResponse>[number];

/** One caption line: the earcons that played before it, then who spoke and what (either part may be missing). */
export type Line = { id: number; earcons: string[]; speaker?: "user" | "verbi"; text?: string };
export type BankRequest = { id: number; type: string; fields: [string, string][] };
export type Feed = {
  since: number;
  lines: Line[];
  screen: z.infer<typeof Screen>;
  requests: BankRequest[];
  attacks: Partial<Record<Attack, AttackResult>>;
  audioReceived: boolean;
  transcriptReceived: boolean;
};

export const MAX_LINES = 200; // keeps the whole conversation scrollable; older lines drop off

// Follow new lines only while the reader is at (or within 40 px of) the bottom.
export const shouldStick = (scrollTop: number, scrollHeight: number, clientHeight: number) => scrollHeight - scrollTop - clientHeight <= 40;
export const MAX_REQUESTS = 3;

export const EMPTY_FEED: Feed = {
  since: 0,
  lines: [],
  screen: { state: "idle" },
  requests: [],
  attacks: {},
  audioReceived: false,
  transcriptReceived: false,
};

/** Clears the panels but keeps the cursor, so the next poll only brings new events. */
export const resetFeed = (feed: Feed): Feed => ({ ...EMPTY_FEED, since: feed.since });

export function applyEvents(feed: Feed, events: VerbiEvent[]): Feed {
  return events.reduce(applyEvent, feed);
}

function applyEvent(feed: Feed, e: VerbiEvent): Feed {
  if (e.id <= feed.since) return feed; // already seen (overlapping polls)
  const next = { ...feed, since: e.id };
  if (e.channel === "mirror" && e.type === "caption") {
    const caption = Caption.safeParse(e.payload);
    if (caption.success) next.lines = addCaption(feed.lines, e.id, caption.data);
  } else if (e.channel === "mirror" && e.type === "earcon") {
    const earcon = Earcon.safeParse(e.payload);
    if (earcon.success) next.lines = addEarcon(feed.lines, e.id, earcon.data.name);
  } else if (e.channel === "mirror" && e.type === "screen") {
    const screen = Screen.safeParse(e.payload);
    if (screen.success) next.screen = screen.data;
  } else if (e.channel === "bank") {
    const flags = isRecord(e.payload) ? e.payload : {};
    next.requests = [{ id: e.id, type: e.type, fields: bankFields(e.payload) }, ...feed.requests].slice(0, MAX_REQUESTS);
    next.audioReceived = feed.audioReceived || flags.audioReceived === true;
    next.transcriptReceived = feed.transcriptReceived || flags.transcriptReceived === true;
  } else if (e.channel === "redteam") {
    const result = AttackResult.safeParse(e.payload);
    if (result.success) next.attacks = { ...feed.attacks, [result.data.attack]: result.data };
  }
  return next;
}

const last = (lines: Line[]) => lines[lines.length - 1];

function addCaption(lines: Line[], id: number, c: z.infer<typeof Caption>): Line[] {
  const open = last(lines);
  if (open && !open.text) return [...lines.slice(0, -1), { ...open, speaker: c.speaker, text: c.text }];
  return [...lines, { id, earcons: [], speaker: c.speaker, text: c.text }].slice(-MAX_LINES);
}

function addEarcon(lines: Line[], id: number, name: string): Line[] {
  const open = last(lines);
  if (open && !open.text) return [...lines.slice(0, -1), { ...open, earcons: [...open.earcons, name] }];
  return [...lines, { id, earcons: [name] }].slice(-MAX_LINES);
}

const isRecord = (v: unknown): v is Record<string, unknown> => typeof v === "object" && v !== null && !Array.isArray(v);
const snake = (key: string) => key.replace(/[A-Z]/g, (c) => `_${c.toLowerCase()}`);
const clip = (s: string) => (s.length > 22 ? `${s.slice(0, 21)}…` : s);
const LABEL: Record<string, string> = { noncePresent: "nonce", signatureValid: "signature", expiresAt: "expiry" };
// Flags are pinned below the list, currency joins the amount, and intent ids are noise from the back of the hall.
const HIDDEN = new Set(["audioReceived", "transcriptReceived", "currency", "intentId"]);

function fieldValue(key: string, v: unknown): string | null {
  if (key === "amount" && typeof v === "number") return `${v.toFixed(2)} PKR`;
  if (key === "noncePresent") return v ? "present" : "absent";
  if (key === "signatureValid") return v ? "valid" : "invalid";
  if (key === "expiresAt") return v ? "present" : "absent";
  if (typeof v === "string" || typeof v === "number" || typeof v === "boolean") return clip(String(v));
  return null;
}

/** The bank log as key/value rows: snake_case keys, one level of nesting flattened, long values clipped. */
export function bankFields(payload: unknown): [string, string][] {
  if (!isRecord(payload)) return [];
  return Object.entries(payload).flatMap(([key, v]): [string, string][] => {
    if (HIDDEN.has(key)) return [];
    if (isRecord(v)) return bankFields(Object.fromEntries(Object.entries(v).filter(([, inner]) => !isRecord(inner))));
    const value = fieldValue(key, v);
    return value === null ? [] : [[LABEL[key] ?? snake(key), value]];
  });
}
