/**
 * Learning HUB: calendar feed subscription rules (CAL-006). A subscribed ICS
 * feed is a read-only layer with a visible refresh state. The parser and the
 * exporter live in `ics.ts`; this file holds the schedule, the state the user
 * sees, the report of unsupported features and the rule that a feed address is
 * a secret.
 */

/** Hourly by default (CAL-006 rule 2, a proposal). */
export const DEFAULT_FEED_REFRESH_MINUTES = 60
const MIN_FEED_REFRESH_MINUTES = 15

export interface FeedState {
  /** ISO time of the last refresh that worked, if any. */
  lastSuccessAt: string | null
  /** ISO time of the last attempt, worked or not. */
  lastAttemptAt: string | null
  /** Message of the last failed attempt, cleared by the next success. */
  lastError: string | null
}

export const EMPTY_FEED_STATE: FeedState = {
  lastSuccessAt: null,
  lastAttemptAt: null,
  lastError: null,
}

/** The refresh interval to use: a saved value no shorter than 15 minutes, else hourly. */
export function refreshInterval(saved: unknown): number {
  return typeof saved === 'number' && Number.isFinite(saved) && saved >= MIN_FEED_REFRESH_MINUTES
    ? Math.floor(saved)
    : DEFAULT_FEED_REFRESH_MINUTES
}

/** Records the result of one attempt. A failure keeps the last success time. */
export function recordRefresh(
  state: FeedState,
  at: string,
  outcome: { ok: true } | { ok: false; error: string },
): FeedState {
  return outcome.ok
    ? { lastSuccessAt: at, lastAttemptAt: at, lastError: null }
    : { ...state, lastAttemptAt: at, lastError: outcome.error }
}

/** True when a scheduled refresh is due. A feed never tried is due now. */
export function refreshDue(state: FeedState, nowMs: number, intervalMinutes: number): boolean {
  if (state.lastAttemptAt === null) return true
  const last = Date.parse(state.lastAttemptAt)
  return Number.isNaN(last) || nowMs - last >= intervalMinutes * 60_000
}

export type FeedStatus = 'never' | 'fresh' | 'stale' | 'error'

/**
 * What the layer shows: `error` while the last attempt failed, `stale` when a
 * success is older than two intervals, `never` before the first success.
 */
export function feedStatus(state: FeedState, nowMs: number, intervalMinutes: number): FeedStatus {
  if (state.lastError !== null) return 'error'
  if (state.lastSuccessAt === null) return 'never'
  const last = Date.parse(state.lastSuccessAt)
  return Number.isNaN(last) || nowMs - last > intervalMinutes * 2 * 60_000 ? 'stale' : 'fresh'
}

export type UnsupportedFeature = 'attendee-responses' | 'attachments' | 'alarms'

const FEATURE_PATTERNS: [UnsupportedFeature, RegExp][] = [
  ['attendee-responses', /^ATTENDEE[;:]/gim],
  ['attachments', /^ATTACH[;:]/gim],
  ['alarms', /^BEGIN:VALARM\s*$/gim],
]

/**
 * Lists each unsupported feature found in an ICS text with how many times it
 * appears, so the import report names them instead of dropping them silently
 * (CAL-006 rule 4). Features that are absent are not listed.
 */
export function unsupportedFeatures(ics: string): { feature: UnsupportedFeature; count: number }[] {
  const out: { feature: UnsupportedFeature; count: number }[] = []
  for (const [feature, pattern] of FEATURE_PATTERNS) {
    const count = ics.match(pattern)?.length ?? 0
    if (count > 0) out.push({ feature, count })
  }
  return out
}

/**
 * The only part of a feed address that may reach analytics or an export: the
 * host. The path and query carry the secret (rule 5). Anything that is not a
 * web address gives `unknown`.
 */
export function feedAnalyticsLabel(url: string): string {
  try {
    const parsed = new URL(url.replace(/^webcal:/i, 'https:'))
    return parsed.protocol === 'https:' || parsed.protocol === 'http:' ? parsed.hostname : 'unknown'
  } catch {
    return 'unknown'
  }
}

/** A feed layer is read-only and its event details never copy into shared pages (rules 1 and 3). */
export const FEED_LAYER_POLICY = { readOnly: true, copyDetailsToSharedPages: false } as const
