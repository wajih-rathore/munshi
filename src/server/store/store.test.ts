import { afterEach, describe, expect, it, vi } from "vitest";
import { MemoryStore } from "./memory";
import { UpstashStore } from "./upstash";

describe("MemoryStore", () => {
  afterEach(() => vi.useRealTimers());

  it("gets, sets and copies values like Redis would (JSON, no shared references)", async () => {
    const s = new MemoryStore();
    const value = { a: 1 };
    await s.set("k", value);
    value.a = 2;
    expect(await s.get("k")).toEqual({ a: 1 });
    expect(await s.get("missing")).toBeNull();
  });

  it("expires keys after ttlSeconds", async () => {
    vi.useFakeTimers();
    const s = new MemoryStore();
    await s.set("k", "v", { ttlSeconds: 60 });
    vi.advanceTimersByTime(59_000);
    expect(await s.get("k")).toBe("v");
    vi.advanceTimersByTime(1_000);
    expect(await s.get("k")).toBeNull();
  });

  it("take() is single-use even when called concurrently", async () => {
    const s = new MemoryStore();
    await s.set("token", 1);
    const results = await Promise.all([s.take("token"), s.take("token"), s.take("token")]);
    expect(results.filter((r) => r !== null)).toEqual([1]);
  });

  it("incr counts from 1, push/range keep order, clear wipes", async () => {
    const s = new MemoryStore();
    expect(await Promise.all([s.incr("n"), s.incr("n"), s.incr("n")])).toEqual([1, 2, 3]);
    for (const x of ["a", "b", "c"]) await s.push("l", x);
    expect(await s.range("l")).toEqual(["a", "b", "c"]);
    expect(await s.range("l", 1)).toEqual(["b", "c"]);
    expect(await s.range("none")).toEqual([]);
    await s.del("n");
    expect(await s.get("n")).toBeNull();
    await s.clear();
    expect(await s.range("l")).toEqual([]);
  });
});

describe("UpstashStore", () => {
  const mockFetch = (result: unknown, ok = true) => {
    const fn = vi.fn(async () => new Response(JSON.stringify(ok ? { result } : { error: "ERR bad" }), { status: ok ? 200 : 400 }));
    vi.stubGlobal("fetch", fn);
    return fn;
  };
  afterEach(() => vi.unstubAllGlobals());
  const store = () => new UpstashStore("https://example.upstash.io", "tkn");
  const sent = (fn: ReturnType<typeof mockFetch>) => {
    const [url, init] = fn.mock.calls[0] as unknown as [string, RequestInit];
    return { url, auth: (init.headers as Record<string, string>).Authorization, body: JSON.parse(init.body as string) };
  };

  it("sends one REST command per call with the bearer token", async () => {
    const fn = mockFetch("OK");
    await store().set("k", { a: 1 }, { ttlSeconds: 60 });
    expect(sent(fn)).toEqual({ url: "https://example.upstash.io", auth: "Bearer tkn", body: ["SET", "k", '{"a":1}', "EX", "60"] });
  });

  it.each([
    ["get", (s: UpstashStore) => s.get("k"), ["GET", "k"], '{"a":1}', { a: 1 }],
    ["get missing", (s: UpstashStore) => s.get("k"), ["GET", "k"], null, null],
    ["take", (s: UpstashStore) => s.take("k"), ["GETDEL", "k"], '"v"', "v"],
    ["incr", (s: UpstashStore) => s.incr("n"), ["INCR", "n"], 7, 7],
    ["push", (s: UpstashStore) => s.push("l", { x: 1 }), ["RPUSH", "l", '{"x":1}'], 1, undefined],
    ["range", (s: UpstashStore) => s.range("l", 2), ["LRANGE", "l", "2", "-1"], ['{"x":1}', "2"], [{ x: 1 }, 2]],
    ["del", (s: UpstashStore) => s.del("k"), ["DEL", "k"], 1, undefined],
    ["clear", (s: UpstashStore) => s.clear(), ["FLUSHDB"], "OK", undefined],
  ])("%s maps to the Redis command and parses the reply", async (_name, call, command, reply, expected) => {
    const fn = mockFetch(reply);
    expect(await call(store())).toEqual(expected);
    expect(sent(fn).body).toEqual(command);
  });

  it("throws on an Upstash error", async () => {
    mockFetch(null, false);
    await expect(store().get("k")).rejects.toThrow(/Upstash GET failed: ERR bad/);
  });
});
