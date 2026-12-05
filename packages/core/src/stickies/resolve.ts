/**
 * Resolving and hiding stickies (COL-1012). Hiding is personal; it never changes the page for others.
 */

export const RESOLVED_KEEP_MS = 30 * 24 * 60 * 60 * 1000

export interface ResolvableSticky {
  id: string
  resolved: boolean
  resolvedAt: number | null
}

/** Any editor can resolve or reopen a sticky. */
export function resolveSticky<T extends ResolvableSticky>(sticky: T, actorRole: string, now: number): T {
  if (actorRole !== 'editor' && actorRole !== 'owner') return sticky
  return { ...sticky, resolved: true, resolvedAt: now }
}

export function reopenSticky<T extends ResolvableSticky>(sticky: T, actorRole: string): T {
  if (actorRole !== 'editor' && actorRole !== 'owner') return sticky
  return { ...sticky, resolved: false, resolvedAt: null }
}

/** Resolved stickies are hidden by default. A viewer may choose to show them. */
export function visibleStickies<T extends ResolvableSticky>(
  stickies: readonly T[],
  viewer: { hideAll: boolean; showResolved: boolean },
): T[] {
  if (viewer.hideAll) return []
  return stickies.filter((s) => !s.resolved || viewer.showResolved)
}

/** A resolved sticky is kept for 30 days, then it may be removed. */
export function resolvedExpired(sticky: ResolvableSticky, now: number): boolean {
  if (!sticky.resolved || sticky.resolvedAt === null) return false
  return now - sticky.resolvedAt >= RESOLVED_KEEP_MS
}
