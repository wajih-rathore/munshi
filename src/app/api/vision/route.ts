// POST /api/vision: {imageBase64, kind} -> BillInfo | {note} via getAi().readImage.
import { z } from "zod";
import { notImplemented, readJson } from "@/server/http";

const Body = z.object({
  imageBase64: z.string().min(1).max(6_000_000), // ~4.5 MB image, under Vercel's body limit
  kind: z.enum(["bill", "note"]),
});

export async function POST(req: Request) {
  const body = await readJson(req, Body);
  if (body instanceof Response) return body;
  return notImplemented();
}
