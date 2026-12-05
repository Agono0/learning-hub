/**
 * What each feature does with the network off (OFS-001).
 *
 * The question "can I do this offline?" has an answer per feature, and the answer is not always yes or
 * no: some things work fully from a download, some work but wait to send, and some cannot work at all.
 * This module is that table, as data, with the reason for every limit, so the help screen and the
 * interface read from one list instead of each screen guessing.
 *
 * The capability facts themselves are not re-derived here: what the device can do offline is
 * `capabilities` in `packages/core/src/offline/capabilities.ts`, and this table is the reader-facing
 * statement of what that means per feature.
 *
 * What it does not do: it does not check the network or the cache. It answers from the table.
 */

/** How much of a feature works with no connection. */
export type OfflineLevel = 'full' | 'limited' | 'unavailable'

/** One row of the table. */
export interface OfflineRow {
  /** Stable feature id, such as `review` or `capture`. */
  feature: string
  level: OfflineLevel
  /** Why the level is what it is; required for anything but `full` (rule 2). */
  reasonKey: string | null
}

/** The table, one row per feature (rule 1). */
export const OFFLINE_TABLE: readonly OfflineRow[] = [
  { feature: 'review', level: 'full', reasonKey: null },
  { feature: 'reading', level: 'full', reasonKey: null },
  { feature: 'notes', level: 'full', reasonKey: null },
  { feature: 'capture', level: 'limited', reasonKey: 'a16.offline.reason.captureQueued' },
  { feature: 'search', level: 'limited', reasonKey: 'a16.offline.reason.searchLocalOnly' },
  { feature: 'ai', level: 'unavailable', reasonKey: 'a16.offline.reason.aiNeedsNetwork' },
  { feature: 'sync', level: 'limited', reasonKey: 'a16.offline.reason.syncWaitsForNetwork' },
  { feature: 'collab', level: 'unavailable', reasonKey: 'a16.offline.reason.collabNeedsNetwork' },
  {
    feature: 'marketplace',
    level: 'unavailable',
    reasonKey: 'a16.offline.reason.marketplaceNeedsNetwork',
  },
] as const

/** The version this table describes, so a release notes when it changed (rule 4). */
export const OFFLINE_TABLE_VERSION = 1

/** The row for one feature, or null when the feature is not in the table. */
export function offlineRow(feature: string): OfflineRow | null {
  return OFFLINE_TABLE.find((row) => row.feature === feature) ?? null
}

/** Every feature the app has a row for (rule 1). */
export function offlineFeatures(): string[] {
  return OFFLINE_TABLE.map((row) => row.feature)
}

/** True when every row that is not `full` gives its reason (rule 2). */
export function everyLimitHasReason(): boolean {
  return OFFLINE_TABLE.every(
    (row) => row.level === 'full' || (row.reasonKey !== null && row.reasonKey !== ''),
  )
}

/** The label key for a level (rule 5: the words live in the lane, in both locales). */
export function levelLabelKey(level: OfflineLevel): string {
  switch (level) {
    case 'full':
      return 'a16.offline.level.full'
    case 'limited':
      return 'a16.offline.level.limited'
    case 'unavailable':
      return 'a16.offline.level.unavailable'
  }
}

/** The rows the help screen lists, in table order (rule 3). */
export function helpRows(): OfflineRow[] {
  return [...OFFLINE_TABLE]
}
