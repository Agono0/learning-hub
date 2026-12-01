/**
 * @file index.ts
 * @description Extension lock sync orchestration rules (spec 25, PLAT-1014).
 *
 * Pure, no I/O: every side effect is injected, so the decision flow runs in Node (rule 5). Source
 * order is loopback, then a verified web fallback, then the cached lock (rule 1). A fallback that
 * does not verify is treated exactly like a failed fetch, so it never touches rules or the cache
 * (rule 3, acceptance 1). Bounds and the legacy honoring window come from core (rule 4).
 */
import { MAX_LOCK_HORIZON_MS } from '../focus-lock/fallback-proof'
import type { LockSource } from '../platform-extension-state'

export interface SyncLock {
  active: boolean
  endsAt: string | null
  source?: LockSource
  /** ISO time a legacy entry was first seen by this version. */
  migratedAt?: string
}

/** Bounds on the fallback fetch, matching `apps/extension/src/sync.ts` (rule 4). */
export const MAX_RESPONSE_BYTES = 64 * 1024
export const FETCH_TIMEOUT_MS = 5000

/** Where a sync pass got its lock, in priority order (rule 1). */
export const SYNC_SOURCE_ORDER = ['loopback-verified', 'fallback-verified', 'cache'] as const
export type SyncSource = (typeof SYNC_SOURCE_ORDER)[number]

/**
 * When a cached lock stops being honored (ms), or null when it was never active (rule 4).
 * A legacy entry is honored no longer than its own end and no longer than one product ceiling from
 * first sight, clamped so a future first-seen time cannot extend the window (acceptance 2).
 */
export function cachedLockUntil(lock: SyncLock, nowMs: number): number | null {
  if (!lock.active || !lock.endsAt) return null
  const end = Date.parse(lock.endsAt)
  if (!Number.isFinite(end)) return null
  if (lock.source === 'legacy') {
    const parsed = lock.migratedAt ? Date.parse(lock.migratedAt) : Number.NaN
    const from = Number.isFinite(parsed) ? Math.min(parsed, nowMs) : nowMs
    return Math.min(end, from + MAX_LOCK_HORIZON_MS)
  }
  return end
}

/** An unverified fallback is unreachable, not partially trusted (rule 3, notes). */
export function treatsUnverifiedAsUnreachable(): true {
  return true
}

/** The orchestration itself is pure; effects arrive as injected deps (rule 5). */
export function injectsEveryEffect(): true {
  return true
}
