/**
 * What a shared search covers, and which scope a result belongs to (spec 09 COL-120). One search box
 * serves both the learner's own library and the shared content they can read; the scope says which
 * of the two a query asks for, and every result carries its source so the list can label it.
 */
import type { ResultSource } from './snippet'

/** The three scopes a query can ask for (COL-120: `scope=all|shared|mine`). */
export const SEARCH_SCOPES = ['all', 'shared', 'mine'] as const
export type SearchScope = (typeof SEARCH_SCOPES)[number]

export function parseScope(raw: string | null | undefined): SearchScope | null {
  if (raw === null || raw === undefined || raw === '') return 'all'
  return (SEARCH_SCOPES as readonly string[]).includes(raw) ? (raw as SearchScope) : null
}

/** Where a source sits: the learner's own library, or shared content. */
export function scopeOfSource(source: ResultSource): Exclude<SearchScope, 'all'> {
  return source === 'library' ? 'mine' : 'shared'
}

export interface ScopedResult {
  source: ResultSource
  /** Set when the row is in the trash: not searched unless the toggle includes it. */
  trashed?: boolean
  [key: string]: unknown
}

/** Keep the results the requested scope covers. */
export function filterByScope<T extends ScopedResult>(
  results: readonly T[],
  scope: SearchScope,
): T[] {
  if (scope === 'all') return [...results]
  return results.filter((result) => scopeOfSource(result.source) === scope)
}

/**
 * The trash toggle (rule 7): deleted content is not searched by default, and when the toggle is on
 * the rows are labelled as trash rather than looking like live content.
 */
export function withTrashToggle<T extends ScopedResult>(
  results: readonly T[],
  input: { includeTrash: boolean },
): T[] {
  if (!input.includeTrash) return results.filter((result) => result.trashed !== true)
  return results.map((result) =>
    result.trashed === true ? { ...result, trashLabel: TRASH_LABEL_KEY } : result,
  )
}

export const TRASH_LABEL_KEY = 'collab.search.trash'

/**
 * Rule 3: shared and own results share one list, each labelled with its source, because two search
 * boxes is a worse answer. This adds the scope label the list groups by.
 */
export function labelScopes<T extends ScopedResult>(
  results: readonly T[],
): (T & { scope: Exclude<SearchScope, 'all'> })[] {
  return results.map((result) => ({ ...result, scope: scopeOfSource(result.source) }))
}

/**
 * Rule 8: a readable page whose index is stale may return nothing, and the list then says when the
 * index was last updated rather than implying the content does not exist.
 */
export function emptyStateLine(input: {
  resultCount: number
  indexStale: boolean
}): 'results' | 'no-results' | 'index-stale' {
  if (input.resultCount > 0) return 'results'
  return input.indexStale ? 'index-stale' : 'no-results'
}
