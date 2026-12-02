/**
 * How fresh the search index is (spec 09 COL-122). A local edit is indexed within two seconds, in
 * the same transaction group as the write where possible, and a remote edit is indexed when it is
 * applied, so the index follows history rather than a timer. The result list says how old the index
 * is only when it is genuinely behind, a schema change bumps the index version and triggers a
 * rebuild rather than a partial migration, and an index write failure never fails the content
 * write: the failure is recorded and the rebuild path covers it.
 */
export const INDEX_WRITE_WINDOW_MS = 2_000

/** How far behind the content the index must be before the learner is told about it. */
export const FRESHNESS_LAG_MS = 60_000

/** The shape the index tables expect. A change here means a rebuild, never a partial migration. */
export const INDEX_SCHEMA_VERSION = 1

export interface FreshnessLine {
  code: 'search.index-stale'
  indexedAtMs: number
  /** How long after the newest content change the index was last written. */
  ageMs: number
}

/**
 * The line under the results, or null when the index is close enough that saying anything would
 * only worry the learner. It appears when the newest indexed change is older than the newest
 * content change by more than a minute.
 */
export function freshnessLine(input: {
  lastIndexedAtMs: number | null
  lastContentChangeAtMs: number | null
  nowMs: number
}): FreshnessLine | null {
  if (input.lastIndexedAtMs === null) return null
  if (input.lastContentChangeAtMs === null) return null
  const lag = input.lastContentChangeAtMs - input.lastIndexedAtMs
  if (lag <= FRESHNESS_LAG_MS) return null
  return {
    code: 'search.index-stale',
    indexedAtMs: input.lastIndexedAtMs,
    ageMs: input.nowMs - input.lastIndexedAtMs,
  }
}

/** A local write is indexed straight away; this says whether it already landed inside the window. */
export function indexedWithinWindow(input: {
  writtenAtMs: number
  indexedAtMs: number | null
}): boolean {
  if (input.indexedAtMs === null) return false
  return input.indexedAtMs - input.writtenAtMs <= INDEX_WRITE_WINDOW_MS
}

/** A stored version that is not the current one means a rebuild, not a partial migration. */
export function needsRebuild(
  storedVersion: number | null,
  currentVersion: number = INDEX_SCHEMA_VERSION,
): boolean {
  return storedVersion !== currentVersion
}

/**
 * An index write that failed leaves the content write alone: the caller keeps the content, records
 * the failure, and the rebuild path picks the rows up later.
 */
export function indexFailureLeavesContent(input: { contentWritten: boolean }): {
  contentKept: boolean
  rebuildRequired: true
} {
  return { contentKept: input.contentWritten, rebuildRequired: true }
}
