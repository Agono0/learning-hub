/**
 * Learning HUB — offline responses the interface can speak (PWS-004).
 *
 * The worker already answers a failed API GET with 503 and
 * `{"ok":false,"error":"offline"}`, and serves a cached copy when it has one.
 * The page had no shared way to read either as the same state, so a failure
 * could still read as "no results".
 *
 * This module owns that reading and the one-notice-per-screen rule. The
 * worker, the cache names and the response shape stay in
 * `apps/web/public/sw.js`; the queue captures retry through is OFL-001's, and
 * the announcer queue is LNS-001's.
 */

/** Status the worker returns when the network and the cache both miss. */
export const OFFLINE_STATUS = 503

/** The body field that marks that response. */
export const OFFLINE_ERROR = 'offline'

/** One notice per screen, however many requests failed. */
export const NOTICE_DEDUPE_MS = 1500

export interface OfflineBody {
  ok: false
  error: typeof OFFLINE_ERROR
}

export function isOfflineBody(value: unknown): value is OfflineBody {
  if (typeof value !== 'object' || value === null) return false
  const record = value as Record<string, unknown>
  return record.ok === false && record.error === OFFLINE_ERROR
}

/**
 * One predicate for both shapes a page sees: the worker's 503 body and the
 * `TypeError` a fetch throws when the network is gone. A plain network error
 * that is not offline-shaped is not treated as offline.
 */
export function isOfflineError(input: unknown): boolean {
  if (input instanceof Error) {
    if (input.name === 'TypeError' || input.message.includes('Failed to fetch')) return true
    // The worker's answer does not reach the page as a body object: the shared error path builds
    // the thrown error from the body's `error` string, so the marker travels as the message of a
    // 503. Without this branch a write that never reached the server read as `saved`.
    const status = (input as { status?: unknown }).status
    return status === OFFLINE_STATUS && input.message === OFFLINE_ERROR
  }
  if (typeof input !== 'object' || input === null) return false
  const response = input as { status?: unknown; body?: unknown; error?: unknown }
  if (typeof response.status === 'number' && response.status !== OFFLINE_STATUS) return false
  return isOfflineBody(response.body) || response.error === OFFLINE_ERROR
}

export interface OfflineNotice {
  /** Catalog key for the notice text. */
  key: string
  /** Whether this failure produces the screen's single notice. */
  show: boolean
  /** Whether the announcer queue should speak it. */
  announce: boolean
}

/**
 * Tracks one screen's failures. The first failure shows and announces; every
 * failure inside the dedupe window after it shows nothing, so twenty failed
 * requests produce one notice and one announcement.
 */
export function createOfflineTracker(dedupeMs: number = NOTICE_DEDUPE_MS) {
  let lastNoticeAt: number | undefined
  return {
    record(now: number): OfflineNotice {
      const first = lastNoticeAt === undefined || now - lastNoticeAt >= dedupeMs
      if (first) lastNoticeAt = now
      return { key: 'pws.offline.notice', show: first, announce: first }
    },
    reset(): void {
      lastNoticeAt = undefined
    },
  }
}

/** A cached copy served offline is marked, with its time when it is known. */
export function staleNotice(cachedAt?: string): { key: string; at?: string } {
  return cachedAt
    ? { key: 'pws.offline.savedData', at: cachedAt }
    : { key: 'pws.offline.savedData' }
}

export type WriteKind = 'capture' | 'other'

export interface WriteOutcome {
  /** The write is held for retry rather than applied. */
  queued: boolean
  /** Catalog key the screen shows. */
  key: string
  /** Always false: an offline write is never reported as saved. */
  saved: false
}

/**
 * What a failed write shows. A capture is offered to the retry queue; anything
 * else gets a plain failure. Neither is ever shown as saved.
 */
export function offlineWriteOutcome(kind: WriteKind): WriteOutcome {
  if (kind === 'capture') {
    return { queued: true, key: 'pws.offline.willSend', saved: false }
  }
  return { queued: false, key: 'pws.offline.writeFailed', saved: false }
}

/** One transition, one event: the caller fires this only on the way offline. */
export function transitionEvent(wasOffline: boolean, isOffline: boolean): string | undefined {
  if (!isOffline || wasOffline) return undefined
  return 'net.offline_detected'
}
