// GET /api/events?since=<id>&channel=<c>: polled every 700 ms. POST: the Verbi client posts mirror captions.
import { z } from "zod";
import { appendEvent, listEvents } from "@/server/events";
import { readJson, readQuery } from "@/server/http";

const Channel = z.enum(["mirror", "guardian", "bank", "redteam"]);

const Query = z.object({
  since: z.coerce.number().int().min(0).default(0),
  channel: Channel.optional(),
});

// Clients may only post to the demo mirror; bank/guardian/redteam events are written server-side.
const Body = z.object({
  channel: z.literal("mirror"),
  type: z.string().min(1).max(64),
  payload: z.unknown().refine((p) => (JSON.stringify(p) ?? "").length <= 4000, "payload too large"),
});

export async function GET(req: Request) {
  const query = readQuery(req, Query);
  if (query instanceof Response) return query;
  return Response.json({ events: await listEvents(query.since, query.channel) });
}

export async function POST(req: Request) {
  const body = await readJson(req, Body);
  if (body instanceof Response) return body;
  return Response.json({ event: await appendEvent("mirror", body.type, body.payload) }, { status: 201 });
}
