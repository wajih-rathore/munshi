// Storage seam. A small Redis-shaped key-value API so MemoryStore (dev/tests) and UpstashStore (Vercel, before the demo)
// are drop-in swaps. Each module owns its key prefix: "bank:", "passkey:", "pay:", "guard:", "events:", "tts:".
import { MemoryStore } from "./memory";
import { UpstashStore } from "./upstash";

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

const holder = globalThis as typeof globalThis & { __verbiStore?: Store };

function createStore(): Store {
  if (process.env.STORE !== "upstash") return new MemoryStore();
  // The Vercel marketplace integration may inject either naming scheme.
  const url = process.env.UPSTASH_REDIS_REST_URL ?? process.env.KV_REST_API_URL;
  const token = process.env.UPSTASH_REDIS_REST_TOKEN ?? process.env.KV_REST_API_TOKEN;
  if (!url || !token) throw new Error("STORE=upstash needs UPSTASH_REDIS_REST_URL and UPSTASH_REDIS_REST_TOKEN");
  return new UpstashStore(url, token);
}

/** STORE=memory (default) or upstash. Must return one shared instance per process. */
export function getStore(): Store {
  return (holder.__verbiStore ??= createStore());
}
