/**
 * Pausing a subscription over a break (SPA-001, spec 15.112).
 *
 * There is one `decidePause` and one `decideResume`: they live in `pause.ts`, which carries the
 * provider maximum (rule 5), the free-limits downgrade (rule 1), the retention line (rule 4), the
 * reminder day (rule 2) and the proration flag on an early resume (rule 3). This module keeps only
 * what the screen needs around them: the offer, the reminder text and the failed-resume effect.
 *
 * What a learner or an owner can do between "keep paying" and "cancel" during
 * an exam break. Whether the payment provider offers a pause is `[unverified]`
 * in the spec, so this module is conditional by construction: the pause is only
 * ever offered when the provider's own capability says it exists, and the
 * screen offers nothing rather than faking one (rule 0).
 *
 * The rules this module holds:
 *
 * - A pause is a stated downgrade for its length (rule 1, DGL-001): nothing
 *   already published or stored is deleted, only new over-limit writes are
 *   refused.
 * - The screen states the resume date, the amount that resumes and the day
 *   before it is charged, and the billing contact is reminded before the resume
 *   (rule 2).
 * - Resuming early is one action, the provider prorates, and the app says so
 *   (rule 3).
 * - Retention keeps its own schedule through the pause and the screen says so
 *   in one line (rule 4, RET-001).
 * - A pause never outruns the provider's own maximum, which is read from the
 *   provider and never hard-coded (rule 5).
 * - A failed resume payment follows BIL-004: no lockout from the user's own
 *   data (rule 6).
 */

/** Shown where a pause would be offered but the provider has no such feature. */
export const PAUSE_UNSUPPORTED_NOTE =
  'Your payment provider does not offer pausing, so this screen does not pretend to.'

export { RESUME_REMINDER_DAYS } from './pause'
import { RESUME_REMINDER_DAYS } from './pause'

const DAY_MS = 24 * 60 * 60 * 1000

export type DayKey = string

export function isDayKey(value: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false
  const parsed = new Date(`${value}T00:00:00.000Z`)
  return Number.isFinite(parsed.getTime()) && parsed.toISOString().slice(0, 10) === value
}

export function addDays(day: DayKey, days: number): DayKey {
  return new Date(new Date(`${day}T00:00:00.000Z`).getTime() + days * DAY_MS)
    .toISOString()
    .slice(0, 10)
}

/** What the pause screen may show at all. */
export function pauseOffer(input: { providerSupportsPause: boolean }): {
  offerControl: boolean
  note: string | null
} {
  return input.providerSupportsPause
    ? { offerControl: true, note: null }
    : { offerControl: false, note: PAUSE_UNSUPPORTED_NOTE }
}

/** The reminder that goes out before the resume, if one is due today. */
export function resumeReminderDue(input: {
  resumeOn: DayKey
  today: DayKey
  resumesAmountMinor: number
  reminderDays?: number
}): { due: boolean; lines: string[] } {
  const reminderDays = input.reminderDays ?? RESUME_REMINDER_DAYS
  const sendOn = addDays(input.resumeOn, -reminderDays)
  if (input.today < sendOn || input.today >= input.resumeOn) return { due: false, lines: [] }
  return {
    due: true,
    lines: [
      `Your paused workspace resumes on ${input.resumeOn}.`,
      `The plan resumes at ${(input.resumesAmountMinor / 100).toFixed(2)} on that day.`,
      'Resume early from the billing screen if you are ready before then.',
    ],
  }
}

/**
 * A resume whose payment fails (rule 6, BIL-004): the workspace keeps the free
 * limits and nobody is locked out of their own data while the retry is open.
 */
export function failedResumeEffect(): {
  locksOwnData: false
  limits: 'free'
  retryAllowed: true
  dunningStarts: true
} {
  return { locksOwnData: false, limits: 'free', retryAllowed: true, dunningStarts: true }
}
