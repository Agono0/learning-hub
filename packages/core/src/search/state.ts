/**
 * Empty, slow and unbuilt search states (spec 18/17 LSR-007).
 *
 * A search that finds nothing, takes long, or runs before the index exists must say which of those happened. An
 * empty list is a claim that there is nothing to find, and that claim is false in three of these states, so each one
 * gets its own words and its own actions. A timeout returns what did arrive and says which kinds did not finish,
 * rather than throwing away results already in hand. A save never fails because the index could not be written: the
 * index is derived and can be rebuilt, the reader's document cannot.
 */

export type SearchState =
  'idle' | 'too-short' | 'building' | 'partial' | 'timeout' | 'no-match' | 'results'

export type IndexState = 'ready' | 'building' | 'missing' | 'disabled'

export interface SearchSituation {
  queryText: string
  hitCount: number
  indexState: IndexState
  timedOut?: boolean
  /** Kinds still running when the results came back. */
  pendingKinds?: readonly string[]
}

/** Below three characters a query is a hint, not a scan of everything. */
export const MIN_QUERY_LENGTH = 3

export function searchState(situation: SearchSituation): SearchState {
  const trimmed = situation.queryText.trim()
  if (trimmed === '') return 'idle'
  if (trimmed.length < MIN_QUERY_LENGTH) return 'too-short'
  if (situation.indexState === 'building' || situation.indexState === 'missing') return 'building'
  if (situation.timedOut === true) return 'timeout'
  if ((situation.pendingKinds ?? []).length > 0) return 'partial'
  return situation.hitCount === 0 ? 'no-match' : 'results'
}

export function stateKey(state: SearchState): string {
  return `l6.search.state.${state}`
}

/** The two suggestions a no-match screen offers: search titles only, or search inside one document. */
export function noMatchActions(): readonly string[] {
  return ['l6.search.action.titlesOnly', 'l6.search.action.insideDocument']
}

/**
 * While the index is unbuilt or rebuilding, title and metadata search still work. Saying so is the difference
 * between a search box that looks broken and one that is honestly limited for a minute.
 */
export function worksWithoutIndex(): readonly string[] {
  return ['title', 'author', 'addedAt']
}

/**
 * An index write that fails never fails the save it came from: it is retried in the background and the document
 * save reports success.
 */
export function saveOutcome(indexWrite: 'ok' | 'failed'): {
  saved: true
  retryIndexInBackground: boolean
} {
  return { saved: true, retryIndexInBackground: indexWrite === 'failed' }
}
