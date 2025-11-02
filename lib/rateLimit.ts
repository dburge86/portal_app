/**
 * Simple in-memory rate limiter for dev. Pluggable design:
 * Swap the storage implementation to Redis/Upstash in production.
 */

type Key = string;
interface Bucket {
  remaining: number;
  resetAt: number; // unix ms
}

const WINDOW_MS = 60_000;

class InMemoryStore {
  private map = new Map<Key, Bucket>();

  get(key: Key): Bucket | undefined {
    const b = this.map.get(key);
    if (!b) return undefined;
    if (Date.now() > b.resetAt) {
      this.map.delete(key);
      return undefined;
    }
    return b;
  }
  set(key: Key, bucket: Bucket) {
    this.map.set(key, bucket);
  }
}

const store = new InMemoryStore();

export function rateLimit({
  key,
  limit = 10,
  windowMs = WINDOW_MS
}: {
  key: string;
  limit?: number;
  windowMs?: number;
}) {
  const now = Date.now();
  const resetAt = now + windowMs;

  const b = store.get(key);
  if (!b) {
    store.set(key, { remaining: limit - 1, resetAt });
    return { ok: true, remaining: limit - 1, resetAt };
  }

  if (b.remaining <= 0) {
    return { ok: false, remaining: 0, resetAt: b.resetAt };
  }

  b.remaining -= 1;
  store.set(key, b);
  return { ok: true, remaining: b.remaining, resetAt: b.resetAt };
}

export function composeRateKey({
  ip,
  userId,
  route
}: {
  ip?: string | null;
  userId?: string | null;
  route: string;
}) {
  return `${route}:${userId ?? "anon"}:${ip ?? "0.0.0.0"}`;
}

