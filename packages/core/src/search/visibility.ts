/**
 * Permission filtering for search results (spec 09 COL-121). The filter runs before a result leaves
 * the server: a result the reader may not open is dropped, never sent as a redacted placeholder,
 * and the count the learner sees is the count of what they may read. The predicate is supplied by
 * the caller so search and page reads use the same permission function, and a rule change cannot
 * leave search on an old rule.
 */

export interface ResultForFilter {
  /** The block the match is in, when the match is inside a block. */
  blockId?: string | null
  /** The page the result belongs to, when it belongs to one. */
  pageId?: string | null
  /** Anything the caller already knows, carried through untouched. */
  [key: string]: unknown
}

/** What the caller may read: a page, or one block inside it. */
export interface ReadAccess {
  /** True when the reader may open the page. */
  canReadPage(pageId: string): boolean
  /** True when the reader may read this block; defaults to the page's answer. */
  canReadBlock?(pageId: string, blockId: string): boolean
}

/**
 * Drop every result the reader may not open. Block visibility is applied per result, so a readable
 * page with one hidden block returns the readable blocks only (rule 7).
 */
export function visibleResults<T extends ResultForFilter>(
  results: readonly T[],
  access: ReadAccess,
): T[] {
  return results.filter((result) => {
    const pageId = result.pageId ?? null
    if (pageId === null) return true
    if (!access.canReadPage(pageId)) return false
    const blockId = result.blockId ?? null
    if (blockId === null) return true
    return access.canReadBlock ? access.canReadBlock(pageId, blockId) : true
  })
}

/** The count shown to the learner: only what they may read (rule 2). */
export function visibleCount(results: readonly ResultForFilter[], access: ReadAccess): number {
  return visibleResults(results, access).length
}

/**
 * Sort and page AFTER filtering, so a page of results is never half empty because hidden rows were
 * removed afterwards (rule 9).
 */
export function visiblePage<T extends ResultForFilter>(
  results: readonly T[],
  access: ReadAccess,
  page: { offset?: number; limit: number },
  compare?: (left: T, right: T) => number,
): { results: T[]; total: number; hasMore: boolean; nextOffset: number | null } {
  const visible = visibleResults(results, access)
  const sorted = compare ? [...visible].sort(compare) : visible
  const offset = Math.max(0, page.offset ?? 0)
  const limit = Math.max(0, page.limit)
  const slice = sorted.slice(offset, offset + limit)
  const nextOffset = offset + slice.length
  const hasMore = nextOffset < sorted.length
  return { results: slice, total: sorted.length, hasMore, nextOffset: hasMore ? nextOffset : null }
}

/** What an open action does when access was revoked between the query and the click (rule 3). */
export type OpenOutcome = { kind: 'open' } | { kind: 'permission'; messageId: string }

export const REVOKED_RESULT_MESSAGE_ID = 'collab.search.result-revoked'

export function openOutcome(input: { stillReadable: boolean }): OpenOutcome {
  return input.stillReadable
    ? { kind: 'open' }
    : { kind: 'permission', messageId: REVOKED_RESULT_MESSAGE_ID }
}

/**
 * The log line for a filtered query: a count and nothing else, so logs never become a leak path
 * (rule 8). No title, no page name, no query text.
 */
export function filterLogLine(input: { filteredCount: number }): {
  action: 'search.filtered'
  filteredCount: number
} {
  return { action: 'search.filtered', filteredCount: Math.max(0, input.filteredCount) }
}
