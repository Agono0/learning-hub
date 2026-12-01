/**
 * @file session.ts
 * @description The warning before a session ends (spec 16.59 TMP-002).
 *
 * A session that ends with no warning takes the reader's work with it: a half written answer, a
 * draft, the place in a long form. The fix is not a longer session, it is a warning early enough to
 * act on, a way to continue without losing the page, and a draft that survives if they do not.
 *
 * This module owns those decisions and nothing else. It is pure and clock-injected, so a test runs a
 * whole expiry with no timers. The sentences are catalog keys
 * (`packages/core/src/i18n/catalogs/lanes/a16-time-limits.ts`), so the warning reads in the reader's
 * language, and the minute count comes from `formatMessage`'s plural support rather than a hand built
 * string.
 *
 * The rules it keeps: warn two minutes before the end, and never less than twenty seconds before it
 * however short the session; continue from the keyboard; keep the draft; announce the warning
 * assertively, because an expiry interrupts what the reader is doing; and return them to the same
 * place after signing in again.
 */

import type { Translator } from '../i18n'

/** Warn this long before a session ends (rule 1). */
export const SESSION_WARNING_MS = 2 * 60_000

/** The shortest warning worth showing; TMP-001 sets twenty seconds as the floor for every limit. */
export const MIN_WARNING_MS = 20_000

/** A session's span, so a short one can warn early enough to leave time to act. */
export interface SessionWindow {
  /** When the session began, in milliseconds. */
  startedAtMs: number
  /** When it ends, in milliseconds. */
  expiresAtMs: number
}

/** What the shell should say about a session right now. */
export interface SessionWarning {
  /** True once the warning point has passed and the session has not expired. */
  show: boolean
  /** Milliseconds left, for a caller that wants to show a countdown. */
  remainingMs: number
}

/**
 * The moment the warning appears: two minutes before the end, half way through a session shorter than
 * four minutes, and never closer than {@link MIN_WARNING_MS} to the end (rule 1).
 */
export function warningAtMs(window: SessionWindow): number {
  const length = Math.max(0, window.expiresAtMs - window.startedAtMs)
  const lead = Math.min(SESSION_WARNING_MS, Math.max(MIN_WARNING_MS, Math.floor(length / 2)))
  // A session shorter than the floor has no room for a warning point before its start, so the warning
  // is there from the first moment rather than at a negative time nobody can reach.
  return Math.max(window.startedAtMs, window.expiresAtMs - lead)
}

/** Whether the warning shows now, and how long is left (rule 1). An expired session shows nothing. */
export function sessionWarning(window: SessionWindow, nowMs: number): SessionWarning {
  const remainingMs = window.expiresAtMs - nowMs
  if (remainingMs <= 0) return { show: false, remainingMs: 0 }
  return { show: nowMs >= warningAtMs(window), remainingMs }
}

/**
 * The warning line, announced assertively (rules 1 and 4).
 *
 * It is assertive rather than polite because the reader is about to lose their place: a polite
 * announcement queues behind whatever is being read and arrives after the session is gone.
 */
export function sessionWarningMessage(
  remainingMs: number,
  t: Translator,
): { text: string; politeness: 'assertive' } {
  const minutes = Math.max(1, Math.ceil(remainingMs / 60_000))
  return { text: t.t('time.session.warning', { count: minutes }), politeness: 'assertive' }
}

/**
 * Continuing keeps the reader where they are and moves the end of the session out (rule 2). The
 * default is the same length the session had, so a short session does not silently become a long one.
 */
export function continueSession(
  window: SessionWindow,
  nowMs: number,
  durationMs?: number,
): SessionWindow {
  const length = durationMs ?? Math.max(0, window.expiresAtMs - window.startedAtMs)
  return { startedAtMs: nowMs, expiresAtMs: nowMs + length }
}

/** True for the keys that continue a session without reaching for a pointer (rule 2). */
export function isContinueKey(key: string): boolean {
  return key === 'Enter' || key === ' ' || key === 'Spacebar'
}

/** What the shell keeps when a session expires, and where to bring the reader back (rules 3 and 5). */
export interface ExpiryPlan {
  /** True when there was work in progress worth keeping. */
  keepDraft: boolean
  /** Where to return after signing in again, or null when there was nowhere in particular. */
  restorePath: string | null
}

/**
 * The plan for an expiring session: keep the draft when there is one, and remember the page so
 * signing in again lands the reader back on it rather than on the home screen (rules 3 and 5).
 */
export function expiryPlan(work: { draft: string | null; path: string | null }): ExpiryPlan {
  const draft = work.draft?.trim() ?? ''
  return { keepDraft: draft.length > 0, restorePath: work.path }
}

/** Where to go after signing in: the remembered page, or a fallback when there is none (rule 5). */
export function restoreAfterSignIn(storedPath: string | null, fallback = '/'): string {
  const path = storedPath?.trim() ?? ''
  return path.startsWith('/') ? path : fallback
}

/** The line after a session has expired, so the reader knows the draft is still there (rule 3). */
export function sessionExpiredMessage(t: Translator): { text: string; politeness: 'assertive' } {
  return { text: t.t('time.session.expired'), politeness: 'assertive' }
}
