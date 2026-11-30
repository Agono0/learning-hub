/**
 * Capture upload retry and the status list rules (spec 17.68 RTY-001 to RTY-003).
 *
 * Pure and clock free: every function takes the time and the random number it needs, so the web
 * capture list and the tests drive it the same way. A capture is saved on the device before any
 * request is made, so a failed upload never loses text; this module decides what the list shows
 * and when the next attempt happens.
 *
 * Rules kept here:
 * - A capture upload is a POST. It retries only when it carries a client id (the idempotency key),
 *   because a retry without one could create the capture twice. Without a client id it makes one call.
 * - Up to {@link CAPTURE_MAX_ATTEMPTS} attempts, delay 800 ms doubling to a 15 s cap, plus or minus
 *   25 percent jitter. A `Retry-After` header beats the computed delay.
 * - Errors a retry cannot fix (validation, too large, conflict, not found) stop at once and offer
 *   "Edit" (validation, too large) rather than "Retry".
 * - `unauthorized` stops all uploads and shows one sign in prompt, not one per item.
 * - No retry runs while the page has been hidden for more than 60 seconds; it resumes when the page
 *   is visible or online again.
 * - A manual Retry starts a fresh count. "Retry all" retries only items that can retry, oldest first.
 */
import { RETRY_BASE_MS, RETRY_CAP_MS, type AppError, type AppErrorCode } from '../errors'

/** Most upload attempts for one capture, the first call included (proposal in RTY-002 rule 5). */
export const CAPTURE_MAX_ATTEMPTS = 5
/** Jitter as a share of the delay, plus or minus. */
export const CAPTURE_JITTER = 0.25
/** A page hidden longer than this pauses retries until it is visible or online again. */
export const HIDDEN_PAUSE_MS = 60_000

export type CaptureUploadState = 'queued' | 'retrying' | 'failed' | 'uploaded'

/** What the status list keeps per capture. */
export interface CaptureUploadItem {
  /** Local id, set before any request. */
  id: string
  /** The idempotency key sent with the upload. Without one the upload never retries. */
  clientId: string | null
  state: CaptureUploadState
  /** Attempts made since the last manual retry. */
  attempts: number
  lastCode: AppErrorCode | null
  /** Epoch ms of the next attempt when state is `retrying`, else null. */
  nextAt: number | null
  /** Epoch ms the capture was made, so "Retry all" can go oldest first. */
  createdAt: number
}

export function newCaptureItem(
  id: string,
  clientId: string | null,
  createdAt: number,
): CaptureUploadItem {
  return { id, clientId, state: 'queued', attempts: 0, lastCode: null, nextAt: null, createdAt }
}

/**
 * Delay before attempt `attempt + 1`, after `attempt` failed. `random` is a number in [0, 1) so
 * tests can pin the jitter. A positive `retryAfterSec` wins over the computed delay (rule 7).
 */
export function captureRetryDelayMs(
  attempt: number,
  random: number,
  retryAfterSec?: number,
): number {
  if (retryAfterSec !== undefined && Number.isFinite(retryAfterSec) && retryAfterSec > 0) {
    return Math.round(retryAfterSec * 1000)
  }
  const base = Math.min(RETRY_CAP_MS, RETRY_BASE_MS * Math.pow(2, Math.max(0, attempt - 1)))
  const spread = (Math.min(1, Math.max(0, random)) * 2 - 1) * CAPTURE_JITTER
  return Math.max(0, Math.round(base * (1 + spread)))
}

/** Whether another attempt is allowed: the error can retry, the upload has a client id, attempts remain. */
export function captureShouldRetry(
  error: AppError,
  attempts: number,
  hasClientId: boolean,
): boolean {
  if (!hasClientId) return false
  if (attempts >= CAPTURE_MAX_ATTEMPTS) return false
  return error.canRetry
}

/** True while retries should wait: the page has been hidden for more than a minute and is still hidden. */
export function retryPausedWhileHidden(hiddenSince: number | null, now: number): boolean {
  return hiddenSince !== null && now - hiddenSince > HIDDEN_PAUSE_MS
}

/**
 * Record one failed attempt. Returns the item as it should be stored: `retrying` with the next time
 * when another attempt is allowed, else `failed`. Pure: the same inputs give the same item.
 */
export function recordAttemptFailure(
  item: CaptureUploadItem,
  error: AppError,
  now: number,
  opts: { random: number; retryAfterSec?: number },
): CaptureUploadItem {
  const attempts = item.attempts + 1
  if (captureShouldRetry(error, attempts, item.clientId !== null)) {
    return {
      ...item,
      state: 'retrying',
      attempts,
      lastCode: error.code,
      nextAt: now + captureRetryDelayMs(attempts, opts.random, opts.retryAfterSec),
    }
  }
  return { ...item, state: 'failed', attempts, lastCode: error.code, nextAt: null }
}

/** Record a successful upload. */
export function recordUploaded(item: CaptureUploadItem): CaptureUploadItem {
  return { ...item, state: 'uploaded', attempts: item.attempts + 1, nextAt: null }
}

/** A manual Retry starts a fresh count and goes back to the queue. */
export function manualRetry(item: CaptureUploadItem): CaptureUploadItem {
  return { ...item, state: 'queued', attempts: 0, lastCode: null, nextAt: null }
}

/** Codes where retrying cannot fix it but editing the capture can. */
const EDIT_CODES: ReadonlySet<AppErrorCode> = new Set(['validation', 'too_large'])

/** Codes where a retry can plausibly work, for items already in `failed`. */
const RETRY_CODES: ReadonlySet<AppErrorCode> = new Set([
  'offline',
  'server',
  'timeout',
  'storage',
  'rate_limited',
  'unknown',
])

/**
 * What the row offers: "retry" for a failed item whose code can retry, "edit" for validation and
 * too large, "sign_in" for unauthorized (shown once at the top, not per row), otherwise nothing.
 */
export type CaptureRowAction = 'retry' | 'edit' | 'sign_in' | 'none'
export function rowAction(item: CaptureUploadItem): CaptureRowAction {
  if (item.state !== 'failed' || item.lastCode === null) return 'none'
  if (item.lastCode === 'unauthorized') return 'sign_in'
  if (EDIT_CODES.has(item.lastCode)) return 'edit'
  return RETRY_CODES.has(item.lastCode) ? 'retry' : 'none'
}

/**
 * "Retry all": the ids of failed items whose code can retry, oldest first (OFL-003 order). Items that
 * need an edit or a sign in are left alone.
 */
export function retryAllIds(items: readonly CaptureUploadItem[]): string[] {
  return items
    .filter((i) => rowAction(i) === 'retry')
    .slice()
    .sort((a, b) => a.createdAt - b.createdAt || a.id.localeCompare(b.id))
    .map((i) => i.id)
}

/**
 * Unauthorized stops every upload that has not finished and shows one prompt. Returns the items
 * with pending ones parked as `failed` (unauthorized) and whether to show the banner. Uploaded items
 * are not touched.
 */
export function stopAllForSignIn(items: readonly CaptureUploadItem[]): {
  items: CaptureUploadItem[]
  showSignInBanner: boolean
} {
  let any = false
  const next = items.map((i) => {
    if (i.state === 'uploaded') return i
    any = true
    return { ...i, state: 'failed' as const, lastCode: 'unauthorized' as const, nextAt: null }
  })
  return { items: next, showSignInBanner: any }
}

/** Items due for an attempt now: queued, or retrying with `nextAt` reached. Oldest first. */
export function dueForAttempt(
  items: readonly CaptureUploadItem[],
  now: number,
  hiddenSince: number | null,
): CaptureUploadItem[] {
  if (retryPausedWhileHidden(hiddenSince, now)) return []
  return items
    .filter((i) => i.state === 'queued' || (i.state === 'retrying' && (i.nextAt ?? 0) <= now))
    .slice()
    .sort((a, b) => a.createdAt - b.createdAt || a.id.localeCompare(b.id))
}

/** The calm status line of a row. Seconds are rounded up so "0 seconds" never shows. */
export function statusLine(item: CaptureUploadItem, now: number): string {
  switch (item.state) {
    case 'queued':
      return 'Waiting to upload'
    case 'uploaded':
      return 'Uploaded'
    case 'retrying': {
      const secs = Math.max(1, Math.ceil(((item.nextAt ?? now) - now) / 1000))
      return `Retrying in ${secs} ${secs === 1 ? 'second' : 'seconds'} (attempt ${Math.min(CAPTURE_MAX_ATTEMPTS, item.attempts + 1)} of ${CAPTURE_MAX_ATTEMPTS})`
    }
    case 'failed':
      return 'Upload failed'
  }
}

/**
 * The text a polite live region should announce for a change, or null. Only state changes speak
 * (queued, uploaded, failed); a countdown tick or an attempt count change stays silent (rule 6).
 */
export function liveAnnouncement(
  prev: CaptureUploadItem | undefined,
  next: CaptureUploadItem,
): string | null {
  if (prev && prev.state === next.state) return null
  switch (next.state) {
    case 'queued':
      return 'Capture saved. Waiting to upload.'
    case 'uploaded':
      return 'Capture uploaded.'
    case 'failed':
      return 'Capture upload failed.'
    case 'retrying':
      return prev && prev.state === 'retrying' ? null : 'Upload failed, retrying shortly.'
  }
}
