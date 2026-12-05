/**
 * Workspace link health counts (spec 05.17, KNW-314).
 *
 * One panel shows the four counts, each exact and stamped with the time it was
 * computed, each opening its own list. Members with edit rights see it; guests
 * do not. The panel never fixes anything by itself.
 */

/** The four counts the panel shows, in panel order (KNW-314 rule 1). */
export const LINK_HEALTH_KEYS = ['brokenLinks', 'orphans', 'deadEnds', 'unlinkedMentions'] as const

export type LinkHealthKey = (typeof LINK_HEALTH_KEYS)[number]

/** Where each count opens its list. */
export const LINK_HEALTH_HREFS: Record<LinkHealthKey, string> = {
  brokenLinks: '/settings/workspace/links/broken',
  orphans: '/settings/workspace/links/orphans',
  deadEnds: '/settings/workspace/links/dead-ends',
  unlinkedMentions: '/settings/workspace/links/unlinked',
}

export interface LinkHealthInput {
  counts: Record<LinkHealthKey, number>
  /** When the scans that produced the counts ran. */
  computedAt: number
  /** Admin set targets, per count (rule 7). */
  targets?: Partial<Record<LinkHealthKey, number | null>>
}

export interface LinkHealthRow {
  key: LinkHealthKey
  count: number
  href: string
  computedAt: number
  /** True when an admin target is set and the count is over it. */
  overTarget: boolean
}

export type LinkHealthRole = 'owner' | 'admin' | 'editor' | 'commenter' | 'viewer' | 'guest'

/** The panel is for members with edit rights, not guests (rule 6). */
export function canSeeLinkHealth(role: LinkHealthRole): boolean {
  return role === 'owner' || role === 'admin' || role === 'editor'
}

/**
 * The four panel rows. Counts are passed through untouched, so a count is
 * always the scan's own number rather than a recomputation here.
 */
export function linkHealthRows(input: LinkHealthInput): LinkHealthRow[] {
  return LINK_HEALTH_KEYS.map((key) => {
    const count = input.counts[key]
    const target = input.targets?.[key] ?? null
    return {
      key,
      count,
      href: LINK_HEALTH_HREFS[key],
      computedAt: input.computedAt,
      overTarget: target != null && count > target,
    }
  })
}
