// Request builders for calling route handlers directly in tests.
export const ORIGIN = "http://localhost:3000";

export const get = (path: string) => new Request(`${ORIGIN}${path}`);

export const post = (path: string, body?: unknown) =>
  new Request(`${ORIGIN}${path}`, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: body === undefined ? undefined : JSON.stringify(body),
  });

/** Status + parsed JSON body. */
export async function call(handler: Promise<Response> | Response) {
  const res = await handler;
  // eslint-disable-next-line @typescript-eslint/no-explicit-any -- tests poke at arbitrary response shapes
  return { status: res.status, body: (await res.json()) as any };
}
