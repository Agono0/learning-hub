/** Retention rules for page history (bundle 6a). Pure: the caller passes the clock. */
import type { SnapshotReason } from './snapshots'

export const MAX_VERSIONS = 200
export const MAX_AGE_DAYS = 90
export const MAX_PINS = 20
export const MAX_NAME_CHARS = 60
const DAY_MS = 86_400_000

/** What the user can pick for the age limit: 30, 90 or 365 days, or null for forever (HIS-022.2). */
export const RETENTION_CHOICES: readonly (number | null)[] = [30, 90, 365, null]

export interface RetentionPolicy {
  /** Versions older than this many days go; null keeps them forever. */
  maxAgeDays: number | null
  /** The newest N versions of a page are kept at most. */
  maxVersions: number
}

export const DEFAULT_RETENTION_POLICY: RetentionPolicy = {
  maxAgeDays: MAX_AGE_DAYS,
  maxVersions: MAX_VERSIONS,
}

/** Clamp stored or posted values to a policy the rules accept; anything else reads as the default. */
export function normalizeRetentionPolicy(input: {
  maxAgeDays?: unknown
  maxVersions?: unknown
}): RetentionPolicy {
  const days = input.maxAgeDays
  const max = input.maxVersions
  return {
    maxAgeDays:
      days === null
        ? null
        : typeof days === 'number' && RETENTION_CHOICES.includes(days)
          ? days
          : MAX_AGE_DAYS,
    maxVersions:
      typeof max === 'number' && Number.isInteger(max) && max >= 10 && max <= 1000
        ? max
        : MAX_VERSIONS,
  }
}

/** Whether `next` keeps less history than `prev`: a shorter age limit or a lower version cap. */
export function isLowering(prev: RetentionPolicy, next: RetentionPolicy): boolean {
  const age = (p: RetentionPolicy) => (p.maxAgeDays === null ? Infinity : p.maxAgeDays)
  return age(next) < age(prev) || next.maxVersions < prev.maxVersions
}

/** True when a version made at `createdAt` is already outside the age limit at `now`. */
export function isOutsideWindow(createdAt: number, now: number, policy: RetentionPolicy): boolean {
  return policy.maxAgeDays !== null && createdAt < now - policy.maxAgeDays * DAY_MS
}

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
export function planRetention(
  rows: readonly RetentionRow[],
  now: number,
  policy: RetentionPolicy = DEFAULT_RETENTION_POLICY,
): number[] {
  const newest = rows.reduce((max, r) => Math.max(max, r.version), 0)
  const protectedRow = (r: RetentionRow) =>
    r.pinned || r.version === 1 || r.reason === 'baseline' || r.version === newest
  const remove = new Set<number>()
  for (const r of rows)
    if (!protectedRow(r) && isOutsideWindow(r.createdAt, now, policy)) remove.add(r.version)
  const oldestFirst = rows
    .filter((r) => !protectedRow(r) && !remove.has(r.version))
    .sort((a, b) => a.version - b.version)
  let remaining = rows.length - remove.size
  for (const r of oldestFirst) {
    if (remaining <= policy.maxVersions) break
    remove.add(r.version)
    remaining--
  }
  return [...remove].sort((a, b) => a - b)
}
