// In-process Store for dev, tests and the first deploy. getStore() keeps the instance on globalThis so Next dev reloads keep state.
// Not shared across Vercel instances: switch to UpstashStore before the demo.
// Values are stored as JSON strings so behaviour matches Redis (no shared object references, Uint8Array does not survive).
import type { Store } from "./store";

type Entry = { value: string | string[]; expiresAt?: number };

export class MemoryStore implements Store {
  private readonly data = new Map<string, Entry>();

  // Synchronous on purpose: take() and incr() must not yield between read and write.
  private live(key: string): Entry | undefined {
    const entry = this.data.get(key);
    if (entry?.expiresAt !== undefined && entry.expiresAt <= Date.now()) {
      this.data.delete(key);
      return undefined;
    }
    return entry;
  }

  private read<T>(key: string): T | null {
    const value = this.live(key)?.value;
    return typeof value === "string" ? (JSON.parse(value) as T) : null;
  }

  async get<T>(key: string): Promise<T | null> {
    return this.read<T>(key);
  }
  async set<T>(key: string, value: T, opts?: { ttlSeconds?: number }): Promise<void> {
    const expiresAt = opts?.ttlSeconds ? Date.now() + opts.ttlSeconds * 1000 : undefined;
    this.data.set(key, { value: JSON.stringify(value), expiresAt });
  }
  async take<T>(key: string): Promise<T | null> {
    const value = this.read<T>(key);
    this.data.delete(key);
    return value;
  }
  async del(key: string): Promise<void> {
    this.data.delete(key);
  }
  async incr(key: string): Promise<number> {
    const next = (this.read<number>(key) ?? 0) + 1;
    this.data.set(key, { value: String(next), expiresAt: this.live(key)?.expiresAt });
    return next;
  }
  async push<T>(key: string, value: T): Promise<void> {
    const list = this.live(key)?.value;
    this.data.set(key, { value: [...(Array.isArray(list) ? list : []), JSON.stringify(value)] });
  }
  async range<T>(key: string, start = 0): Promise<T[]> {
    const list = this.live(key)?.value;
    return Array.isArray(list) ? list.slice(start).map((item) => JSON.parse(item) as T) : [];
  }
  async clear(): Promise<void> {
    this.data.clear();
  }
}
