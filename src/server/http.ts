// Small helpers shared by the API routes: zod-validated input and the standard error responses.
import { z } from "zod";

export const notImplemented = () => Response.json({ error: "not implemented" }, { status: 501 });

/** A plain-language error the client can speak as-is. */
export const fail = (status: number, error: string, extra?: object) => Response.json({ error, ...extra }, { status });

const invalid = (error: z.ZodError) =>
  Response.json(
    { error: "invalid request", issues: error.issues.map((i) => ({ path: i.path.join("."), message: i.message })) },
    { status: 400 },
  );

/** Parses the JSON body with `schema`. Returns the data, or a 400 Response to return as-is. */
export async function readJson<S extends z.ZodType>(req: Request, schema: S): Promise<z.infer<S> | Response> {
  const parsed = schema.safeParse(await req.json().catch(() => undefined));
  return parsed.success ? parsed.data : invalid(parsed.error);
}

/** Same as readJson for the URL query string (use z.coerce for numbers). */
export function readQuery<S extends z.ZodType>(req: Request, schema: S): z.infer<S> | Response {
  const parsed = schema.safeParse(Object.fromEntries(new URL(req.url).searchParams));
  return parsed.success ? parsed.data : invalid(parsed.error);
}
