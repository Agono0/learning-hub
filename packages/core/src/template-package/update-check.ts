/**
 * Update checking (VTB-521). A device looks for a new release when a template page opens (at most
 * once per six hours per template), on app start, and on a manual "check now". A check is one
 * conditional request for the manifest: a 304 means nothing changed and nothing is downloaded. The
 * rules here are pure: they take the last check state and the clock and answer whether to check,
 * what a response means, and when a silent host has gone stale.
 */
export const CHECK_WINDOW_MS = 6 * 60 * 60 * 1000
export const STALE_AFTER_MS = 30 * 24 * 60 * 60 * 1000

export type CheckTrigger = 'open' | 'app-start' | 'manual'

export interface CheckState {
  /** When this install last asked its host, whatever the answer. */
  lastCheckedAt: number | null
  /** The ETag the last successful answer carried, sent back as `If-None-Match`. */
  etag: string | null
  /** When the host last answered at all; silence for 30 days makes the subscription stale. */
  hostAnsweredAt: number | null
  /** Set once when the learner was told the host is stale, so it is said once (rule 6). */
  staleNotifiedAt: number | null
}

export const EMPTY_CHECK_STATE: CheckState = {
  lastCheckedAt: null,
  etag: null,
  hostAnsweredAt: null,
  staleNotifiedAt: null,
}

/** Rule 1: a manual check always runs; an automatic one waits out the six-hour window. */
export function dueForCheck(state: CheckState, now: number, trigger: CheckTrigger): boolean {
  if (trigger === 'manual') return true
  if (state.lastCheckedAt === null) return true
  return now - state.lastCheckedAt >= CHECK_WINDOW_MS
}

/** Rule 3: with "save data" on, a metered connection is not checked automatically. */
export function skipForConnection(input: {
  trigger: CheckTrigger
  saveData: boolean
  metered: boolean
}): boolean {
  return input.trigger !== 'manual' && input.saveData && input.metered
}

/** Rule 2: one conditional request. No ETag yet means a plain GET. */
export function conditionalHeaders(state: CheckState): Record<string, string> {
  return state.etag ? { 'If-None-Match': state.etag } : {}
}

export type CheckOutcome = 'not-modified' | 'updated' | 'failed'

export interface CheckResponse {
  /** HTTP status, or null when the request never reached the host. */
  status: number | null
  etag?: string | null
}

export interface CheckResult {
  outcome: CheckOutcome
  /** True only for a 200: a 304 downloads nothing (rule 2). */
  download: boolean
  state: CheckState
}

/** Fold one answer into the install's check state. A failed request is not a check that ran. */
export function readCheckResponse(
  state: CheckState,
  response: CheckResponse,
  now: number,
): CheckResult {
  const status = response.status
  if (status === 304)
    return {
      outcome: 'not-modified',
      download: false,
      state: { ...state, lastCheckedAt: now, hostAnsweredAt: now, etag: state.etag },
    }
  if (status !== null && status >= 200 && status < 300)
    return {
      outcome: 'updated',
      download: true,
      state: {
        lastCheckedAt: now,
        hostAnsweredAt: now,
        etag: response.etag ?? state.etag,
        staleNotifiedAt: state.staleNotifiedAt,
      },
    }
  return { outcome: 'failed', download: false, state }
}

/** Rule 6: a host that has not answered for 30 days marks the subscription stale. */
export function isStale(state: CheckState, now: number): boolean {
  if (state.hostAnsweredAt === null) return state.lastCheckedAt !== null && now - state.lastCheckedAt >= STALE_AFTER_MS
  return now - state.hostAnsweredAt >= STALE_AFTER_MS
}

/** True the first time the learner should be told, and never again until the host answers. */
export function shouldNotifyStale(state: CheckState, now: number): boolean {
  return isStale(state, now) && state.staleNotifiedAt === null
}

export function noteStaleNotified(state: CheckState, now: number): CheckState {
  return state.staleNotifiedAt === null ? { ...state, staleNotifiedAt: now } : state
}

/** "Last checked" for the learner: the time, or the word for never. */
export function lastCheckedLabel(state: CheckState, now: number): 'never' | 'recent' | 'stale' {
  if (state.lastCheckedAt === null) return 'never'
  return isStale(state, now) ? 'stale' : 'recent'
}
