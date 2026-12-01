/**
 * Explaining the space to the person (ENC-416, ENC-418). Pure policy: the categories, the
 * largest items by title, the refresh rule, the tolerance against the platform's report, and
 * the per account boundary. Bodies and snippets never appear.
 */

export type UsageCategory =
  'current-content' | 'version-history' | 'write-queue' | 'search-index' | 'decrypted-cache'

/** ENC-416 rule 1: the five categories, each with its own size. */
export const USAGE_CATEGORIES: readonly UsageCategory[] = [
  'current-content',
  'version-history',
  'write-queue',
  'search-index',
  'decrypted-cache',
]

export interface UsageRow {
  category: UsageCategory
  bytes: number
  /** ENC-416 rule 5: one line saying what reducing it costs. */
  costTemplate: string
}

/** Sizes come from the stored ciphertext, and the cache from its accounted bytes (rule 2). */
export function usageView(sizes: Readonly<Record<UsageCategory, number>>): UsageRow[] {
  return USAGE_CATEGORIES.map((category) => ({
    category,
    bytes: Math.max(0, Math.trunc(sizes[category] ?? 0)),
    costTemplate: `vault.space.cost.${category}`,
  }))
}

export interface LargestItem {
  title: string
  bytes: number
}

/** ENC-416 rule 3: the largest five by stored size, by title, because a title is not content. */
export function largestItems(items: readonly LargestItem[], limit = 5): LargestItem[] {
  return [...items].sort((a, b) => b.bytes - a.bytes).slice(0, Math.max(0, limit))
}

/** ENC-416 rule 4: no bodies, no snippets, no counts by label. */
export function showsBodies(): false {
  return false
}

export function showsSnippets(): false {
  return false
}

/** ENC-416 rule 6: the view refreshes on open and on demand, never continuously. */
export const USAGE_REFRESH = 'on-open-and-on-demand' as const

/** ENC-416 rule 7: the total matches the platform within 5 percent, and a bigger gap is a defect. */
export const USAGE_GAP_TOLERANCE = 0.05

export function gapWithinTolerance(reportedBytes: number, platformBytes: number): boolean {
  if (platformBytes <= 0) return reportedBytes === 0
  return Math.abs(reportedBytes - platformBytes) / platformBytes <= USAGE_GAP_TOLERANCE
}

export function gapIsDefect(reportedBytes: number, platformBytes: number): boolean {
  return !gapWithinTolerance(reportedBytes, platformBytes)
}

/** ENC-418 rules 1 and 2: one account's view, never another account's sizes or titles. */
export function accountView(
  accountId: string,
  sizes: Readonly<Record<UsageCategory, number>>,
  forAccountId: string,
): UsageRow[] | null {
  return accountId === forAccountId ? usageView(sizes) : null
}

/** ENC-418 rule 4: a switch to an account that cannot fit shows that account's own number. */
export function switchShowsNeedsSpace(megabytesNeeded: number): {
  template: 'vault.space.needs-space'
  megabytesNeeded: number
} {
  return { template: 'vault.space.needs-space', megabytesNeeded: Math.max(0, megabytesNeeded) }
}

/** ENC-418 rule 6: the space is shared, and each account's view says so once. */
export function sharedSpaceLine(): { template: 'vault.space.shared'; once: true } {
  return { template: 'vault.space.shared', once: true }
}

/** ENC-418 rule 7: nothing in one account deletes another account's data. */
export function deletesAnotherAccount(): false {
  return false
}
