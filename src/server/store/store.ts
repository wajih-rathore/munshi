// Storage seam. A small Redis-shaped key-value API so MemoryStore (dev/tests) and UpstashStore (Vercel, before the demo)
// are drop-in swaps. Each module owns its key prefix: "bank:", "passkey:", "pay:", "guard:", "events:".

export interface Store {
  get<T>(key: string): Promise<T | null>;
  set<T>(key: string, value: T, opts?: { ttlSeconds?: number }): Promise<void>;
  /** Atomic read-and-delete (Redis GETDEL). Burns single-use payment intents and challenges. */
  take<T>(key: string): Promise<T | null>;
  del(key: string): Promise<void>;
  /** Atomic counter (Redis INCR). Event ids, transaction ids. */
  incr(key: string): Promise<number>;
  /** Append to a list (Redis RPUSH). */
  push<T>(key: string, value: T): Promise<void>;
  /** Items from 0-based index `start` to the end (Redis LRANGE start -1). */
  range<T>(key: string, start?: number): Promise<T[]>;
  /** Wipe everything (demo reset, tests). */
  clear(): Promise<void>;
}

/** STORE=memory (default) or upstash. Must return one shared instance per process. */
export function getStore(): Store {
  if (process.env.STORE === "upstash") throw new Error("not implemented: UpstashStore (src/server/store/upstash.ts)");
  throw new Error("not implemented");
}
