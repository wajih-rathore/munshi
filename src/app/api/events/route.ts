// GET /api/events?since=<id>&channel=<c>: polled every 700 ms. POST: the Verbi client posts mirror captions.
import { z } from "zod";
import { notImplemented, readJson, readQuery } from "@/server/http";

const Channel = z.enum(["mirror", "guardian", "bank", "redteam"]);

const Query = z.object({
  since: z.coerce.number().int().min(0).default(0),
  channel: Channel.optional(),
});

// Clients may only post to the demo mirror; bank/guardian/redteam events are written server-side.
const Body = z.object({
  channel: z.literal("mirror"),
  type: z.string().min(1).max(64),
  payload: z.unknown(),
});

export async function GET(req: Request) {
  const query = readQuery(req, Query);
  if (query instanceof Response) return query;
  return notImplemented();
}

export async function POST(req: Request) {
  const body = await readJson(req, Body);
  if (body instanceof Response) return body;
  return notImplemented();
}
