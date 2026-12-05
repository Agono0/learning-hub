/**
 * Record cache, conflict detection and ambiguity (spec 26-local-sync-device-discovery: DISC-005,
 * DISC-039, DISC-072, DISC-073).
 *
 * Browsing keeps what it heard with bounded lifetimes, re-queries before expiry, and treats
 * conflicting answers as a signal rather than noise.
 *
 * Rules encoded here:
 * - Host-tied records live 120 s, everything else 75 min (DISC-005 rules 1 and 2).
 * - Peer-supplied TTLs are clamped to 2-120 minutes, so an absurd TTL never extends a peer's life
 *   (DISC-072 rule 3).
 * - A record is due for refresh at 80 percent of its TTL (DISC-005 rule 3, DISC-072 rule 1).
 * - A goodbye is honoured after a one-second grace, so a live responder can rescue the record
 *   (DISC-004 rule 3); until then the entry is kept with a one-second life.
 * - Same name, type and class with different rdata is a conflict; identical rdata from another
 *   host is not, because proxies are allowed (DISC-039 rule 1, DISC-003 rule 1).
 * - A conflict between two other hosts marks the row ambiguous and ambiguous rows never
 *   auto-connect (DISC-039 rules 3 and 4).
 * - `lastSeenMs` moves only on a live response, never on a cache read (DISC-005 rule 5).
 */
import {
  CACHE_TTL_CEILING_SECONDS,
  CACHE_TTL_FLOOR_SECONDS,
  GOODBYE_GRACE_MS,
  HOST_RECORD_TTL_SECONDS,
  REFRESH_RATIO,
} from './constants'
import { recordTypeCode } from './wire'
import type { DnsResourceRecord } from './wire'

export type CacheConflictKind = 'own-name' | 'ambiguous'

export interface CacheConflict {
  kind: CacheConflictKind
  name: string
  /** The rdata already held, and the rdata that arrived. */
  held: string
  arrived: string
  atMs: number
}

export interface DiscoveryCacheEntry {
  key: string
  record: DnsResourceRecord
  /** Epoch ms when this record last arrived live. */
  receivedAtMs: number
  expiresAtMs: number
  refreshAtMs: number
  /** Set when a goodbye arrived: the entry is dropped at this time unless rescued. */
  goodbyeAtMs?: number
  /** Set when two other hosts disagree about this name. */
  ambiguous?: boolean
}

export interface CacheApplyResult {
  added: string[]
  refreshed: string[]
  conflicts: CacheConflict[]
  goodbyes: string[]
}

/** Stable identity of a record for cache purposes: name, type and class. */
export function recordKey(record: DnsResourceRecord): string {
  return `${record.name.toLowerCase()}|${recordTypeCode(record)}|${record.class ?? 1}`
}

/** A comparable form of a record's data, for conflict detection. */
export function rdataFingerprint(record: DnsResourceRecord): string {
  const data = record.data
  switch (data.type) {
    case 'A':
    case 'AAAA':
      return data.address.toLowerCase()
    case 'PTR':
      return data.target.toLowerCase()
    case 'TXT':
      return data.entries.join('\u0000')
    case 'SRV':
      return `${data.priority}|${data.weight}|${data.port}|${data.target.toLowerCase()}`
    case 'unknown':
      return Array.from(data.rdata).join(',')
  }
}

/** Clamps a peer-supplied TTL into the accepted window (DISC-072 rule 3). */
export function clampTtlSeconds(ttl: number): number {
  if (!Number.isFinite(ttl)) return CACHE_TTL_FLOOR_SECONDS
  return Math.min(Math.max(Math.round(ttl), CACHE_TTL_FLOOR_SECONDS), CACHE_TTL_CEILING_SECONDS)
}

/** Default TTL for a record type before a peer's value is applied (DISC-005 rules 1 and 2). */
export function defaultTtlSeconds(record: DnsResourceRecord): number {
  const type = record.data.type
  return type === 'A' || type === 'AAAA' || type === 'SRV' ? HOST_RECORD_TTL_SECONDS : 4500
}

/**
 * The cache. It holds no timer: `sweep` and `dueForRefresh` are asked by the caller, so a fake
 * clock drives refresh and expiry in tests.
 */
export class RecordCache {
  private readonly entries = new Map<string, DiscoveryCacheEntry>()

  constructor(private readonly ownNames: () => string[] = () => []) {}

  get size(): number {
    return this.entries.size
  }

  get(key: string): DiscoveryCacheEntry | undefined {
    return this.entries.get(key)
  }

  /** All entries, newest first by `receivedAtMs`. */
  list(): DiscoveryCacheEntry[] {
    return [...this.entries.values()].sort((a, b) => b.receivedAtMs - a.receivedAtMs)
  }

  /**
   * Applies a live response. A TTL-0 record is a goodbye (DISC-004 rule 2); a conflicting rdata
   * for a held record is a conflict (DISC-039 rule 1).
   */
  apply(records: DnsResourceRecord[], nowMs: number): CacheApplyResult {
    const result: CacheApplyResult = { added: [], refreshed: [], conflicts: [], goodbyes: [] }
    const own = new Set(this.ownNames().map((name) => name.toLowerCase()))
    for (const record of records) {
      const key = recordKey(record)
      const fingerprint = rdataFingerprint(record)
      if (record.ttl === 0) {
        const held = this.entries.get(key)
        if (held) {
          held.goodbyeAtMs = nowMs + GOODBYE_GRACE_MS
          result.goodbyes.push(key)
        }
        continue
      }
      const held = this.entries.get(key)
      if (held && rdataFingerprint(held.record) !== fingerprint) {
        const kind: CacheConflictKind = own.has(record.name.toLowerCase())
          ? 'own-name'
          : 'ambiguous'
        result.conflicts.push({
          kind,
          name: record.name,
          held: rdataFingerprint(held.record),
          arrived: fingerprint,
          atMs: nowMs,
        })
        if (kind === 'ambiguous') held.ambiguous = true
        continue
      }
      const ttlSeconds = clampTtlSeconds(record.ttl)
      const entry: DiscoveryCacheEntry = {
        key,
        record: { ...record, ttl: ttlSeconds },
        receivedAtMs: nowMs,
        expiresAtMs: nowMs + ttlSeconds * 1000,
        refreshAtMs: nowMs + Math.floor(ttlSeconds * 1000 * REFRESH_RATIO),
      }
      if (held) {
        entry.ambiguous = held.ambiguous
        this.entries.set(key, entry)
        result.refreshed.push(key)
      } else {
        this.entries.set(key, entry)
        result.added.push(key)
      }
    }
    return result
  }

  /** Keys whose 80-percent refresh time has passed (DISC-005 rule 3). */
  dueForRefresh(nowMs: number): string[] {
    return [...this.entries.values()]
      .filter((entry) => entry.refreshAtMs <= nowMs && entry.expiresAtMs > nowMs)
      .map((entry) => entry.key)
  }

  /** Drops expired entries and entries whose goodbye grace has passed. Returns the dropped keys. */
  sweep(nowMs: number): string[] {
    const dropped: string[] = []
    for (const [key, entry] of this.entries) {
      const goodbyeDone = entry.goodbyeAtMs !== undefined && nowMs >= entry.goodbyeAtMs
      if (goodbyeDone || nowMs >= entry.expiresAtMs) {
        this.entries.delete(key)
        dropped.push(key)
      }
    }
    return dropped
  }

  /** True when a row must not auto-connect (DISC-039 rule 4). */
  isAmbiguous(key: string): boolean {
    return this.entries.get(key)?.ambiguous === true
  }

  clear(): void {
    this.entries.clear()
  }
}
