/**
 * Lightweight bounded TTL cache used to avoid hammering upstream air-quality and
 * geocoding APIs on repeated reloads. Disabled during automated tests.
 */
export class TtlCache<T> {
  private readonly store = new Map<string, { expiresAt: number; payload: T }>();

  constructor(
    private readonly ttlMs: number,
    private readonly maxEntries = 40
  ) {}

  get(key: string): T | null {
    if (process.env.NODE_ENV === 'test') return null;
    const hit = this.store.get(key);
    if (!hit) return null;
    if (Date.now() > hit.expiresAt) {
      this.store.delete(key);
      return null;
    }
    return hit.payload;
  }

  set(key: string, payload: T): void {
    if (process.env.NODE_ENV === 'test') return;
    if (this.store.size >= this.maxEntries) {
      const oldestKey = this.store.keys().next().value;
      if (oldestKey !== undefined) this.store.delete(oldestKey);
    }
    this.store.set(key, { expiresAt: Date.now() + this.ttlMs, payload });
  }
}
