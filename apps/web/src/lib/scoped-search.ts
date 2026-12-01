import { SEARCH_KIND_LABELS } from './search-kinds'

export interface ScopedSearchHit {
  kind: string
  id: number
  title: string
  snippet: string
  href: string
  done?: boolean
}
/** PGS-041: one parse problem with its span in the typed query, for the underline UI. */
export interface ScopedSearchError {
  code: string
  message: string
  start: number
  end: number
}
/** PGS-041: one applied operator filter, shown as a chip. */
export interface ScopedSearchAppliedFilter {
  key: string
  value: string
  negated?: boolean
}
export interface ScopedSearchResponse {
  ok: boolean
  hits: ScopedSearchHit[]
  mode: 'fts5' | 'like'
  hasMore?: boolean
  nextOffset?: number | null
  scope?: string
  limitedOverview?: boolean
  taskCap?: number | null
  errors?: ScopedSearchError[]
  filters?: ScopedSearchAppliedFilter[]
  unsupported?: string[]
  /** One chip per tag operator; `dead` is a deleted tag (PGS-041 rule 6). */
  tagChips?: import('@learning-hub/core/search/tag-chips').TagChip[]
  // Additive operator metadata: which filter keys the index applies and which it
  // parses but ignores, so help text can never advertise a filter that does nothing.
  operatorSupport?: { supported: string[]; recognized: string[] }
}
export interface SearchPageState {
  key: string
  data?: ScopedSearchResponse
  loading: boolean
  error: string | null
  offset: number
}
export function searchKey(query: string, kind: string): string {
  return JSON.stringify([query.trim().slice(0, 200), kind])
}
export function searchScopeLabel(kind: string): string {
  return kind === 'all' ? 'All kinds overview' : (SEARCH_KIND_LABELS[kind] ?? kind)
}
export function searchRequest(query: string, kind: string, offset = 0) {
  return { q: query.trim().slice(0, 200), kind, limit: 24, offset }
}
export function beginSearch(key: string, state?: SearchPageState, append = false): SearchPageState {
  return {
    key,
    data: append && state?.key === key ? state.data : undefined,
    loading: true,
    error: null,
    offset: append && state?.key === key ? state.offset : 0,
  }
}
export function finishSearch(
  state: SearchPageState,
  key: string,
  response: ScopedSearchResponse,
  offset: number,
): SearchPageState {
  if (state.key !== key || !state.loading || offset < state.offset) return state
  const hits = offset > 0 ? [...(state.data?.hits ?? []), ...response.hits] : response.hits
  const seen = new Set<string>()
  const unique = hits.filter((hit) => {
    const id = `${hit.kind}:${hit.id}`
    if (seen.has(id)) return false
    seen.add(id)
    return true
  })
  return { key, loading: false, error: null, offset, data: { ...response, hits: unique } }
}
export function failSearch(state: SearchPageState, key: string, message: string): SearchPageState {
  return state.key === key ? { ...state, loading: false, error: message } : state
}
export function canLoadMore(state: SearchPageState): boolean {
  const next = state.data?.nextOffset
  return (
    !state.loading &&
    state.data?.hasMore === true &&
    typeof next === 'number' &&
    next > state.offset &&
    next <= 5000
  )
}
