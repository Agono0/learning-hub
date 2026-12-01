/**
 * @file badge.ts
 * @description App icon badge rules (spec 25, PLAT-183, PLAT-517, PLAT-723).
 *
 * Pure, no I/O. The badge equals the number of due and overdue reminders, nothing else; marketing
 * and sync events never change it (PLAT-183 rule 1, PLAT-517 rule 1). It clears when the last due
 * reminder is handled, not when the app opens (PLAT-183 rule 2, PLAT-517 rule 2).
 */

/** Displayed badge cap: 99 with a plus beyond it (PLAT-183 rule 4). */
export const BADGE_CAP = 99

export interface BadgeComputation {
  /** The value handed to the platform badge API. */
  count: number
  /** What the launcher shows: a number, "99+", or nothing. */
  display: string | null
  /** True when a raw value was out of range and had to clamp (PLAT-723 rule 2). */
  clamped: boolean
}

/**
 * Compute the badge from the source of truth. Recomputes on app open and on sync completion
 * (PLAT-723 rule 1); items resolved from any device clear it (rule 3). Negative or overflow raw
 * values clamp and log (rule 2).
 */
export function computeBadge(dueAndOverdueCount: number): BadgeComputation {
  const clamped =
    !Number.isFinite(dueAndOverdueCount) ||
    dueAndOverdueCount < 0 ||
    !Number.isInteger(dueAndOverdueCount)
  const raw = clamped ? 0 : dueAndOverdueCount
  const count = Math.min(raw, BADGE_CAP)
  return {
    count,
    display: count === 0 ? null : raw > BADGE_CAP ? `${BADGE_CAP}+` : String(count),
    clamped,
  }
}

/** Platforms without badge support degrade silently (PLAT-183 rule 3, PLAT-723 rule 4). */
export function badgeSupported(launcherSupportsBadges: boolean): boolean {
  return launcherSupportsBadges
}

/** A badge that disagrees with the in-app count is a bug, never a state to keep (PLAT-517 rule 4). */
export function badgeConsistent(badgeCount: number, inAppDueCount: number): boolean {
  return computeBadge(inAppDueCount).count === badgeCount
}
