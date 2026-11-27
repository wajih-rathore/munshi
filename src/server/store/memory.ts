// In-process Store for dev, tests and the first deploy. Keep the instance on globalThis so Next dev reloads keep state.
// Not shared across Vercel instances: switch to UpstashStore before the demo.
import type { Store } from "./store";

export class MemoryStore implements Store {
  async get<T>(key: string): Promise<T | null> {
    throw new Error("not implemented");
  }
  async set<T>(key: string, value: T, opts?: { ttlSeconds?: number }): Promise<void> {
    throw new Error("not implemented");
  }
  async take<T>(key: string): Promise<T | null> {
    throw new Error("not implemented");
  }
  async del(key: string): Promise<void> {
    throw new Error("not implemented");
  }
  async incr(key: string): Promise<number> {
    throw new Error("not implemented");
  }
  async push<T>(key: string, value: T): Promise<void> {
    throw new Error("not implemented");
  }
  async range<T>(key: string, start?: number): Promise<T[]> {
    throw new Error("not implemented");
  }
  async clear(): Promise<void> {
    throw new Error("not implemented");
  }
}
