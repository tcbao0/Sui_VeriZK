/**
 * Simple in-memory cache for nullifier deduplication.
 * Key = nullifier address, Value = paperId
 *
 * Production: Replace with Redis for horizontal scaling.
 */

interface CacheEntry {
  paperId: string;
  addedAt: number;
}

const cache = new Map<string, CacheEntry>();
const TTL_MS = 60 * 60 * 1000; // 1 hour TTL

export const nullifierCache = {
  has(nullifier: string): boolean {
    const entry = cache.get(nullifier);
    if (!entry) return false;

    if (Date.now() - entry.addedAt > TTL_MS) {
      cache.delete(nullifier);
      return false;
    }
    return true;
  },

  add(nullifier: string, paperId: string): void {
    cache.set(nullifier, { paperId, addedAt: Date.now() });
  },

  getPaperId(nullifier: string): string | null {
    return cache.get(nullifier)?.paperId ?? null;
  },

  size(): number {
    return cache.size;
  },

  clear(): void {
    cache.clear();
  },
};
