// Polling event log (no WebSockets on Vercel). Appends to the Store; clients poll GET /api/events?since=<id>&channel=<c>.
import type { VerbiEvent } from "@/lib/contracts";

export type EventChannel = VerbiEvent["channel"];

/** Assigns the next numeric id and an ISO timestamp, stores and returns the event. */
export async function appendEvent(channel: EventChannel, type: string, payload: unknown): Promise<VerbiEvent> {
  throw new Error("not implemented");
}

/** Events with id > since, oldest first; all channels when channel is omitted. */
export async function listEvents(since: number, channel?: EventChannel): Promise<VerbiEvent[]> {
  throw new Error("not implemented");
}
