/**
 * Temporary page grants (spec 09 COL-1170). A grant that carries an end time stops working on its
 * own: the server compares the stored UTC end with its own clock on every request, so nothing has to
 * run at the moment it lapses (the read-time rule in `./effective-role`).
 *
 * Limits are ours, not a vendor's: fifteen minutes at the shortest so a grant is never a sneaky
 * one-off, ninety days at the longest so a grant never becomes a quiet permanent share.
 */
import type { ShareLevel } from '../pages/share-levels'

export const GRANT_MIN_MS = 15 * 60 * 1000
export const GRANT_MAX_MS = 90 * 24 * 60 * 60 * 1000

/** The picker's choices, shortest first. A custom end time is clamped to the same bounds. */
export const GRANT_PRESETS = ['15m', '1h', '8h', '1d', '7d', '30d', '90d'] as const
export type GrantPreset = (typeof GRANT_PRESETS)[number]

const PRESET_MS: Record<GrantPreset, number> = {
  '15m': 15 * 60 * 1000,
  '1h': 60 * 60 * 1000,
  '8h': 8 * 60 * 60 * 1000,
  '1d': 24 * 60 * 60 * 1000,
  '7d': 7 * 24 * 60 * 60 * 1000,
  '30d': 30 * 24 * 60 * 60 * 1000,
  '90d': 90 * 24 * 60 * 60 * 1000,
}

/** A custom end time pulled into the bounds rather than refused, so a picker cannot fail late. */
export function clampGrantEnd(endMs: number, nowMs: number): number {
  return Math.min(Math.max(endMs, nowMs + GRANT_MIN_MS), nowMs + GRANT_MAX_MS)
}

/** The end time for a preset. */
export function grantEndFor(preset: GrantPreset, nowMs: number): number {
  return clampGrantEnd(nowMs + PRESET_MS[preset], nowMs)
}

export type GrantState = 'active' | 'expired' | 'permanent'

/** Where a grant stands at one instant. A permanent grant has no end and never lapses. */
export function grantState(grant: { expiresAtMs: number | null }, nowMs: number): GrantState {
  if (grant.expiresAtMs === null) return 'permanent'
  return grant.expiresAtMs > nowMs ? 'active' : 'expired'
}

/** True while the grant still gives access. */
export function isGrantActive(grant: { expiresAtMs: number | null }, nowMs: number): boolean {
  return grantState(grant, nowMs) !== 'expired'
}

/** A level as a number, widest first, so two levels can be compared. */
const LEVEL_RANK: Record<ShareLevel, number> = { full: 4, edit: 3, comment: 2, view: 1 }

export function levelRank(level: ShareLevel): number {
  return LEVEL_RANK[level]
}

/** True when `level` is at most `ceiling`, which is how young mode caps a grant at comment. */
export function levelAtMost(level: ShareLevel, ceiling: ShareLevel): boolean {
  return LEVEL_RANK[level] <= LEVEL_RANK[ceiling]
}

/** The levels a grant may carry, widest first. */
export const GRANT_LEVELS: readonly ShareLevel[] = ['full', 'edit', 'comment', 'view']
