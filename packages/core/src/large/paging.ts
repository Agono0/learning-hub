/**
 * Load more, its status and its stop (LDG-002).
 *
 * A "load more" control is a real button that says what it will do and what happened, keeps the
 * reader's focus where it was, and offers a retry when the request failed. Endless scrolling with no
 * stop is not offered: an automatic load is allowed only a few times before the reader has to ask for
 * the next page themselves, so the page cannot grow without bound under a screen reader.
 *
 * What it does not do: it never fetches (the caller owns the request) and never owns text (the label
 * keys are in `i18n/catalogs/lanes/a16-large-lists.ts`).
 */

/** Where a paged list stands. */
export type PagingStatus = 'idle' | 'loading' | 'error' | 'done'

/** Everything the control needs to render. */
export interface PagingState {
  /** Items already shown. */
  loaded: number
  /** Items the query matches, when the server said so. */
  total: number | null
  status: PagingStatus
  /** Automatic loads since the last reader-initiated one. */
  autoLoads: number
}

/** How many automatic loads are allowed before the reader must ask (LDG-002 rule 1). */
export const MAX_AUTO_LOADS = 3

/** A normalized state: counts are whole and never negative, and a finished list is `done`. */
export function pagingState(input: Partial<PagingState> = {}): PagingState {
  const loaded = Math.max(0, Math.floor(input.loaded ?? 0))
  const total =
    input.total === null || input.total === undefined ? null : Math.max(0, Math.floor(input.total))
  const autoLoads = Math.max(0, Math.floor(input.autoLoads ?? 0))
  let status: PagingStatus = input.status ?? 'idle'
  if (status === 'loading' && total !== null && loaded >= total) status = 'done'
  if (status === 'idle' && total !== null && loaded >= total) status = 'done'
  return { loaded, total, status, autoLoads }
}

/** True when another page exists to load. */
export function hasMore(state: PagingState): boolean {
  if (state.status === 'done') return false
  return state.total === null || state.loaded < state.total
}

/**
 * True when the list may load the next page without the reader asking (LDG-002 rule 1).
 *
 * After {@link MAX_AUTO_LOADS} automatic pages the answer is no, and the button is the only way
 * forward. An error also stops automatic loading: a retry is the reader's decision.
 */
export function canAutoLoad(state: PagingState): boolean {
  if (state.status === 'loading' || state.status === 'error') return false
  return hasMore(state) && state.autoLoads < MAX_AUTO_LOADS
}

/** A label key plus its parameters, for the caller's own translation call. */
export interface PagingLabel {
  key: string
  params: Record<string, number | string>
}

/**
 * What the control says, and therefore what a screen reader announces (LDG-002 rule 2).
 *
 * The loaded count is always in the label, so "load more" is never a bare verb with no idea how much
 * is already on screen. The retry label carries the error, because a failed request must not read as
 * "no more results".
 */
export function pagingLabel(state: PagingState): PagingLabel {
  if (state.status === 'loading')
    return { key: 'a16.large.loading', params: { loaded: state.loaded } }
  if (state.status === 'error') return { key: 'a16.large.retry', params: { loaded: state.loaded } }
  if (!hasMore(state)) return { key: 'a16.large.done', params: { loaded: state.loaded } }
  return { key: 'a16.large.loadMore', params: { loaded: state.loaded, total: state.total ?? 0 } }
}

/** True when the control must offer a retry (LDG-002 rule 4). */
export function retryAllowed(state: PagingState): boolean {
  return state.status === 'error'
}

/**
 * Where focus goes after a page arrives (LDG-002 rule 3).
 *
 * Appending rows must not move the reader: focus returns to the same control, which stays in place
 * under the list. `null` means there is nothing left to focus, which happens once the list is done.
 */
export function focusAfterAppend(state: PagingState): 'load-more' | null {
  return hasMore(state) ? 'load-more' : null
}
