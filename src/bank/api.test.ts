import { afterEach, describe, expect, it, vi } from "vitest";
import { loadBank } from "./api";
import { FIXTURES } from "./fixtures";

const ok = (body: unknown) => new Response(JSON.stringify(body), { status: 200 });

afterEach(() => vi.unstubAllGlobals());

describe("loadBank", () => {
  it("uses the server's data when every route answers", async () => {
    const summary = { holderName: "Nasreen Akhtar", accountTail: "6021", balance: 79_350, currency: "PKR" };
    vi.stubGlobal("fetch", async (path: string) => (path.endsWith("summary") ? ok(summary) : ok([])));
    expect(await loadBank()).toEqual({ summary, transactions: [], payees: [] });
  });

  it("falls back per route on non-2xx, wrong shapes and network errors", async () => {
    vi.stubGlobal("fetch", async (path: string) => {
      if (path.endsWith("summary")) return new Response("{}", { status: 501 });
      if (path.endsWith("transactions")) return ok([{ id: 1 }]);
      throw new TypeError("offline");
    });
    expect(await loadBank()).toEqual(FIXTURES);
  });
});
