import { describe, expect, it } from "vitest";
import { z } from "zod";
import { notImplemented, readJson, readQuery } from "./http";

const post = (body: string) => new Request("http://x/api", { method: "POST", body });

describe("route helpers", () => {
  it("returns parsed data for a valid body", async () => {
    expect(await readJson(post('{"text":"hi"}'), z.object({ text: z.string() }))).toEqual({ text: "hi" });
  });

  it("returns a 400 Response for an invalid or non-JSON body", async () => {
    const schema = z.object({ text: z.string() });
    for (const body of ['{"text":1}', "not json"]) {
      const res = await readJson(post(body), schema);
      expect(res).toBeInstanceOf(Response);
      expect((res as Response).status).toBe(400);
    }
  });

  it("coerces query params", () => {
    const q = readQuery(new Request("http://x/api?since=7"), z.object({ since: z.coerce.number() }));
    expect(q).toEqual({ since: 7 });
  });

  it("answers 501 for stubs", async () => {
    const res = notImplemented();
    expect(res.status).toBe(501);
    expect(await res.json()).toEqual({ error: "not implemented" });
  });
});
