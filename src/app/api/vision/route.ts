// POST /api/vision: {imageBase64, kind, name?} -> BillInfo | {note} via getAi().readImage.
// `name` is the bundled demo file name when the client sends one of public/demo/** (the keyless mock matches on it).
import { z } from "zod";
import { en } from "@/lib/i18n/en-server";
import { getAi } from "@/server/ai/provider";
import { UnreadableImageError } from "@/server/ai/vision";
import { fail, readJson } from "@/server/http";

const Body = z.object({
  imageBase64: z.string().min(1).max(6_000_000), // ~4.5 MB image, under Vercel's body limit
  kind: z.enum(["bill", "note"]),
  name: z.string().max(200).optional(),
});

export async function POST(req: Request) {
  const body = await readJson(req, Body);
  if (body instanceof Response) return body;
  try {
    return Response.json(await getAi().readImage(body.imageBase64, body.kind, body.name));
  } catch (e) {
    if (e instanceof UnreadableImageError) return fail(422, en.vision.unreadable);
    console.error("vision failed:", (e as Error).message);
    return fail(502, en.error.service);
  }
}
