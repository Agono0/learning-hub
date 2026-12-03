/**
 * The offline state machine behind spec 16.74 PWS-004.
 *
 * The service worker already answers an uncached API GET with status 503 and body
 * `{"ok":false,"error":"offline"}`, and a failed write reaches the page as a thrown fetch error. Those
 * are one state, not two, and the interface has to say it once per screen rather than once per request.
 *
 * This module is pure and unwired: it decides, from a response or an error and from the events that
 * follow, whether the interface should show the notice, announce it, or mark what it is showing as
 * saved data. Nothing here touches the DOM, the network or the capture queue, so the wiring is a
 * separate change.
 */

/** What a failed request looked like, in the two shapes the worker and the network produce. */
export interface OfflineResponseLike {
  status: number
  /** The parsed body of a worker answer, when the caller has already read it. */
  error?: string
  /** Or the caller's own flag, when it has already decided the answer means offline. */
  offline?: boolean
}

/**
 * True when this response or error means the same thing: the request did not reach the server.
 * A 503 alone is not enough, because a 503 can be a genuine server fault; the worker's offline answer
 * carries `error: 'offline'` in its body. A thrown fetch error (TypeError) is the write case, which the
 * worker never handles.
 */
export function isOfflineError(input: unknown): boolean {
  if (input instanceof TypeError) return true
  if (!input || typeof input !== 'object') return false
  const candidate = input as OfflineResponseLike
  if (candidate.offline === true) return true
  return candidate.status === 503 && candidate.error === 'offline'
}

export interface OfflineState {
  offline: boolean
  /** Whether this screen has already shown the notice for the current drop. */
  noticeShown: boolean
  /** Whether what the screen is showing came from the cache rather than the network. */
  showingSavedData: boolean
  /** When the cached copy was stored, when the response said so. */
  cachedAt: number | null
  /** How many failures the current drop has seen, for the debug line and for tests. */
  failures: number
}

export type OfflineEvent =
  { type: 'failure'; at: number; cachedAt?: number } | { type: 'success' } | { type: 'dismissed' }

export interface OfflineEffects {
  /** Show the one notice for this drop. */
  notice: boolean
  /** Announce it once through the announcer queue, which also dedupes within its own window. */
  announce: boolean
  /** Mark the current content as saved data rather than fresh. */
  markSavedData: boolean
}

export interface OfflineTransition {
  state: OfflineState
  effects: OfflineEffects
}

const QUIET: OfflineEffects = { notice: false, announce: false, markSavedData: false }

export function initialOfflineState(): OfflineState {
  return {
    offline: false,
    noticeShown: false,
    showingSavedData: false,
    cachedAt: null,
    failures: 0,
  }
}

/**
 * One step of the machine.
 *
 * A failure while online enters the offline state and produces the notice, the announcement and the
 * saved-data mark together. A failure while already offline is counted and silent, which is what makes
 * twenty failures on one screen one notice. A success returns to online and clears all three. Dismissing
 * hides the notice without pretending the connection is back.
 */
export function reduceOffline(state: OfflineState, event: OfflineEvent): OfflineTransition {
  switch (event.type) {
    case 'failure': {
      const failures = state.failures + 1
      if (state.offline) {
        const savedNow = event.cachedAt !== undefined && !state.showingSavedData
        return {
          state: {
            ...state,
            failures,
            showingSavedData: state.showingSavedData || event.cachedAt !== undefined,
            cachedAt: state.cachedAt ?? event.cachedAt ?? null,
          },
          effects: savedNow ? { ...QUIET, markSavedData: true } : QUIET,
        }
      }
      return {
        state: {
          offline: true,
          noticeShown: true,
          showingSavedData: event.cachedAt !== undefined,
          cachedAt: event.cachedAt ?? null,
          failures,
        },
        effects: { notice: true, announce: true, markSavedData: event.cachedAt !== undefined },
      }
    }
    case 'success':
      return { state: initialOfflineState(), effects: QUIET }
    case 'dismissed':
      return { state: { ...state, noticeShown: false }, effects: QUIET }
  }
}
