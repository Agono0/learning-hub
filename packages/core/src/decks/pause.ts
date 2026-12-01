/**
 * Pausing a deck until a date (spec 10.35, CFD-001 to CFD-003).
 *
 * A pause is a filter, not a write: the deck leaves the due queue and the forecasts for the span, no
 * card row changes, and due dates keep passing untouched, because the scheduler's inputs stay honest
 * when the truth is simply "these were not reviewed". The deck comes back on its own on the day after
 * its end date, and an open-ended break is not a pause at all: that is suspending the cards.
 *
 * The rules are here, pure and synchronous; the rows live in `@learning-hub/db` (`deck-pause`) and
 * the route in `apps/web/src/server/handlers/decks/[id]/pause`.
 */

/** A pause longer than this is almost certainly a mistake in the date, not a plan. */
export const PAUSE_MAX_DAYS = 365

/** `YYYY-MM-DD`, the shape a day boundary produces (TZP-001). */
const DATE_RE = /^\d{4}-\d{2}-\d{2}$/

export type PauseRefusal = 'date_required' | 'date_invalid' | 'date_too_far' | 'date_already_past'

export type PausePlan =
  | { ok: true; pausedUntil: string; days: number }
  | { ok: false; refusal: PauseRefusal }

function dayNumber(date: string): number {
  return Date.parse(`${date}T00:00:00Z`) / 86_400_000
}

/** The day text a pause can hold, or null when it is not a real calendar date. */
export function parsePauseDate(value: unknown): string | null {
  if (typeof value !== 'string' || !DATE_RE.test(value)) return null
  const ms = Date.parse(`${value}T00:00:00Z`)
  if (!Number.isFinite(ms)) return null
  // Reject 2026-02-31: the parsed day must be the day that was written.
  return new Date(ms).toISOString().slice(0, 10) === value ? value : null
}

/**
 * Whether the deck is out of the queue on `today`. The stored date is the day the deck comes back, so
 * the day before it is still paused and the date itself is not: a learner who says "back on the 12th"
 * studies on the 12th.
 */
export function isPausedOn(pausedUntil: string | null, today: string): boolean {
  const until = parsePauseDate(pausedUntil)
  const day = parsePauseDate(today)
  if (!until || !day) return false
  return dayNumber(day) < dayNumber(until)
}

/** How many days a pause covers, counting today and ending the day before the return. */
export function pauseDays(pausedUntil: string, today: string): number {
  const until = parsePauseDate(pausedUntil)
  const day = parsePauseDate(today)
  if (!until || !day) return 0
  return Math.max(0, dayNumber(until) - dayNumber(day))
}

/**
 * Check a pause before it is stored. The end date is required (an open-ended break is the card or
 * deck suspend, CRD-007), it has to be a real date, it cannot be in the past, and it cannot run past
 * the sanity cap.
 */
export function planPause(input: { pausedUntil: unknown; today: string }): PausePlan {
  if (input.pausedUntil === null || input.pausedUntil === undefined || input.pausedUntil === '') {
    return { ok: false, refusal: 'date_required' }
  }
  const until = parsePauseDate(input.pausedUntil)
  if (!until) return { ok: false, refusal: 'date_invalid' }
  const today = parsePauseDate(input.today)
  if (!today) return { ok: false, refusal: 'date_invalid' }
  const days = pauseDays(until, today)
  if (days <= 0) return { ok: false, refusal: 'date_already_past' }
  if (days > PAUSE_MAX_DAYS) return { ok: false, refusal: 'date_too_far' }
  return { ok: true, pausedUntil: until, days }
}

/**
 * What ending a pause early does: the pause is discarded now, and the same return statement applies
 * as if the end date had arrived. Returns the day the deck is back on, which is today.
 */
export function planUnpause(input: { pausedUntil: string | null; today: string }): {
  wasPaused: boolean
  backOn: string
} {
  return {
    wasPaused: isPausedOn(input.pausedUntil, input.today),
    backOn: parsePauseDate(input.today) ?? input.today,
  }
}
