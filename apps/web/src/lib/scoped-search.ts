import type { Translator } from '@learning-hub/core/i18n'
import { searchKindLabel } from './search-kinds'

/** The selector's words (QRY-006 rule 5): the scope names the group, not a kind. */
export const SCOPE_LABELS: Record<string, string> = {
  all: 'All',
  captures: 'Captures',
  notes: 'Notes',
  reading: 'Reading',
  cards: 'Cards',
}

/**
 * Scope → message key. The English map above stays exported for the palette and the server, which
 * read the words with no translator. The two label functions below take one and do not fall back to
 * it: an optional translator is how `searchScopeLabel(activeScope)` came to paint "All kinds
 * overview" on an Arabic screen in #7659, because a forgotten argument does not fail, it returns
 * English. Required here means a new call site that omits it does not compile.
 */
const SCOPE_LABEL_KEYS: Record<string, string> = {
  all: 'search.scope.all',
  captures: 'search.scope.captures',
  notes: 'search.scope.notes',
  reading: 'search.scope.reading',
  cards: 'search.scope.cards',
}

/** Hits a scoped page holds. Mirrors SCOPE_PAGE_SIZE in core (one number, kept in step by test). */
export const SCOPE_PAGE_SIZE = 25

export interface ScopedSearchHit {
  kind: string
  id: number
  title: string
  snippet: string
  href: string
  snippetRanges?: { start: number; end: number }[]
  matchCount?: number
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
  /** QRY-006: the kinds a scope asked for, when it asked for them by name. */
  kinds?: string[] | null
  /** QRY-006 rule 7: one count label per group for the `All` overview, capped at '100+'. */
  counts?: Record<string, string> | null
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
export function searchKey(query: string, scope: string): string {
  return JSON.stringify([query.trim().slice(0, 200), scope])
}
export function scopeLabel(scope: string, t: Translator['t']): string {
  const key = SCOPE_LABEL_KEYS[scope]
  return key ? t(key) : (SCOPE_LABELS[scope] ?? scope)
}
export function searchScopeLabel(scope: string, t: Translator['t']): string {
  if (scope === 'all') return t('search.scope.all-kinds')
  const key = SCOPE_LABEL_KEYS[scope]
  return key ? t(key) : (SCOPE_LABELS[scope] ?? searchKindLabel(scope, t))
}
/**
 * A scoped request (QRY-006 rule 6): the scope names a group of kinds, the server answers 25 hits a
 * page and says whether there is another page. `All` keeps the capped overview.
 */
export function searchRequest(query: string, scope: string, offset = 0) {
  return {
    q: query.trim().slice(0, 200),
    scope,
    limit: scope === 'all' ? 24 : SCOPE_PAGE_SIZE,
    offset,
  }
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
