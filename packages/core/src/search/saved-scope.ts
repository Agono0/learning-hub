/**
 * Saved searches in shared search (spec 09 COL-125 rules 1, 6, 7 and 10).
 *
 * A saved search is a query and a scope. Reopening it hands back those two things and nothing
 * else, so the results are computed again against the reader's current access (rule 1) and nothing
 * is cached across sessions (rule 10). A saved search is personal: it never becomes a shared object
 * (rule 6), and sharing one is a link to the query, so the recipient sees their own results (rule 7).
 */
export const SEARCH_SCOPES = ['all', 'shared', 'mine'] as const
export type SearchScopeName = (typeof SEARCH_SCOPES)[number]

export function isSearchScope(value: unknown): value is SearchScopeName {
  return typeof value === 'string' && (SEARCH_SCOPES as readonly string[]).includes(value)
}

/** An unknown stored scope reads as `all`, so an old or odd row still opens something sensible. */
export function scopeOrAll(value: unknown): SearchScopeName {
  return isSearchScope(value) ? value : 'all'
}

export interface SavedSearchView {
  name: string
  query: string
  scope: string
}

export interface ReopenedSearch {
  query: string
  scope: SearchScopeName
  /** Always false: reopening re-evaluates, it never replays stored results. */
  fromCache: false
  /** The link a person can send: the query and scope, never results (rule 7). */
  link: string
  /** Catalog key for the scope label, a word and not a colour alone. */
  scopeLabelKey: string
}

export function savedSearchLink(query: string, scope: SearchScopeName): string {
  const params = new URLSearchParams()
  params.set('q', query)
  if (scope !== 'all') params.set('scope', scope)
  return `/search?${params.toString()}`
}

export function reopenSavedSearch(saved: SavedSearchView): ReopenedSearch {
  const scope = scopeOrAll(saved.scope)
  return {
    query: saved.query,
    scope,
    fromCache: false,
    link: savedSearchLink(saved.query, scope),
    scopeLabelKey: `collab.search.saved.scope.${scope}`,
  }
}
