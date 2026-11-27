// Polling event log (no WebSockets on Vercel). Appends to the Store; clients poll GET /api/events?since=<id>&channel=<c>.
import type { VerbiEvent } from "@/lib/contracts";
import { getStore } from "@/server/store/store";

export type EventChannel = VerbiEvent["channel"];

const CHANNELS: EventChannel[] = ["mirror", "guardian", "bank", "redteam"];
/** Kept across demo resets so polling clients never see ids go backwards. */
export const EVENT_SEQ_KEY = "events:seq";
const listKey = (channel: EventChannel) => `events:${channel}`;

/** Assigns the next numeric id and an ISO timestamp, stores and returns the event. */
export async function appendEvent(channel: EventChannel, type: string, payload: unknown): Promise<VerbiEvent> {
  const store = getStore();
  const event: VerbiEvent = { id: await store.incr(EVENT_SEQ_KEY), ts: new Date().toISOString(), channel, type, payload };
  await store.push(listKey(channel), event);
  return event;
}

/** Events with id > since, oldest first; all channels when channel is omitted. */
// shortcut: reads each channel's whole list per poll; fine for a demo-length log, use LRANGE from an index if it grows.
export async function listEvents(since: number, channel?: EventChannel): Promise<VerbiEvent[]> {
  const store = getStore();
  const lists = await Promise.all((channel ? [channel] : CHANNELS).map((c) => store.range<VerbiEvent>(listKey(c))));
  return lists
    .flat()
    .filter((e) => e.id > since)
    .sort((a, b) => a.id - b.id);
}
