/** Retention rules for page history (bundle 6a). Pure: the caller passes the clock. */
import type { SnapshotReason } from './snapshots'

export const MAX_VERSIONS = 200
export const MAX_AGE_DAYS = 90
export const MAX_PINS = 20
export const MAX_NAME_CHARS = 60
const DAY_MS = 86_400_000

export interface RetentionRow {
  version: number
  createdAt: number
  pinned: boolean
  reason: SnapshotReason
}

/**
 * Versions to delete. Never removed: pinned versions, version 1, a baseline, and the newest
 * version. Unprotected versions older than 90 days go first; then, while more than 200 versions
 * remain, the oldest unprotected ones.
 */
export function planRetention(rows: readonly RetentionRow[], now: number): number[] {
  const newest = rows.reduce((max, r) => Math.max(max, r.version), 0)
  const protectedRow = (r: RetentionRow) =>
    r.pinned || r.version === 1 || r.reason === 'baseline' || r.version === newest
  const remove = new Set<number>()
  for (const r of rows)
    if (!protectedRow(r) && r.createdAt < now - MAX_AGE_DAYS * DAY_MS) remove.add(r.version)
  const oldestFirst = rows
    .filter((r) => !protectedRow(r) && !remove.has(r.version))
    .sort((a, b) => a.version - b.version)
  let remaining = rows.length - remove.size
  for (const r of oldestFirst) {
    if (remaining <= MAX_VERSIONS) break
    remove.add(r.version)
    remaining--
  }
  return [...remove].sort((a, b) => a - b)
}
