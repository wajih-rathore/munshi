// Upstash Redis over its REST API (one JSON command array per POST), so Vercel instances share state. No SDK needed.
import type { Store } from "./store";

type Reply<T> = { result?: T; error?: string };

const parse = <T>(raw: string | null): T | null => (raw === null ? null : (JSON.parse(raw) as T));

export class UpstashStore implements Store {
  constructor(
    private readonly url: string,
    private readonly token: string,
  ) {}

  private async cmd<T>(...args: (string | number)[]): Promise<T> {
    const res = await fetch(this.url, {
      method: "POST",
      headers: { Authorization: `Bearer ${this.token}` },
      body: JSON.stringify(args.map(String)),
      cache: "no-store",
    });
    const reply = (await res.json().catch(() => ({}))) as Reply<T>;
    if (!res.ok || reply.error) throw new Error(`Upstash ${args[0]} failed: ${reply.error ?? res.status}`);
    return reply.result as T;
  }

  async get<T>(key: string): Promise<T | null> {
    return parse<T>(await this.cmd<string | null>("GET", key));
  }
  async set<T>(key: string, value: T, opts?: { ttlSeconds?: number }): Promise<void> {
    const json = JSON.stringify(value);
    await (opts?.ttlSeconds ? this.cmd("SET", key, json, "EX", Math.ceil(opts.ttlSeconds)) : this.cmd("SET", key, json));
  }
  async take<T>(key: string): Promise<T | null> {
    return parse<T>(await this.cmd<string | null>("GETDEL", key));
  }
  async del(key: string): Promise<void> {
    await this.cmd("DEL", key);
  }
  async incr(key: string): Promise<number> {
    return this.cmd<number>("INCR", key);
  }
  async push<T>(key: string, value: T): Promise<void> {
    await this.cmd("RPUSH", key, JSON.stringify(value));
  }
  async range<T>(key: string, start = 0): Promise<T[]> {
    return (await this.cmd<string[]>("LRANGE", key, start, -1)).map((item) => JSON.parse(item) as T);
  }
  // shortcut: FLUSHDB wipes the whole database, so give the demo its own Upstash database.
  async clear(): Promise<void> {
    await this.cmd("FLUSHDB");
  }
}
