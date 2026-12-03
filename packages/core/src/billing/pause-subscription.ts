/**
 * Pausing a subscription over a break (SPA-001, spec 15.112).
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

/** Days before the resume that the billing contact hears about it (rule 2). */
export const RESUME_REMINDER_DAYS = 3

const DAY_MS = 24 * 60 * 60 * 1000

export type DayKey = string

export function isDayKey(value: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false
  const parsed = new Date(`${value}T00:00:00.000Z`)
  return Number.isFinite(parsed.getTime()) && parsed.toISOString().slice(0, 10) === value
}

function daysBetween(from: DayKey, to: DayKey): number {
  const a = new Date(`${from}T00:00:00.000Z`).getTime()
  const b = new Date(`${to}T00:00:00.000Z`).getTime()
  return Math.round((b - a) / DAY_MS)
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

export type PauseDecision =
  | {
      ok: true
      resumeOn: DayKey
      /** Rule 1: the workspace runs on the free limits for the pause's length. */
      limitsWhilePaused: 'free'
      deletesStoredOrPublished: false
      refusesNewOverLimitWrites: true
      /** Rule 4: retention keeps its own schedule and the screen says so. */
      retentionKeepsOwnSchedule: true
      retentionLine: string
      /** Rule 2: what the screen must state before the pause is committed. */
      screen: { resumeOn: DayKey; resumesAmountMinor: number; chargedOn: DayKey }
      reminder: { to: 'billing-contact'; sendOn: DayKey }
      /** Rule 5: the provider's own maximum, echoed, never invented. */
      maxResumeOn: DayKey
    }
  | { ok: false; reason: string; offerControl: boolean }

/**
 * Decide a pause. The provider's maximum arrives as `providerMaxPauseDays`,
 * read from the provider's API at the time of the request; nothing here knows
 * a number (rule 5).
 */
export function decidePause(input: {
  providerSupportsPause: boolean
  today: DayKey
  resumeOn: DayKey
  providerMaxPauseDays: number
  resumesAmountMinor: number
  reminderDays?: number
}): PauseDecision {
  if (!input.providerSupportsPause) {
    return { ok: false, reason: PAUSE_UNSUPPORTED_NOTE, offerControl: false }
  }
  if (!isDayKey(input.resumeOn)) {
    return {
      ok: false,
      reason: 'the resume date must be a calendar day (YYYY-MM-DD)',
      offerControl: true,
    }
  }
  if (daysBetween(input.today, input.resumeOn) <= 0) {
    return {
      ok: false,
      reason: 'the resume date must be in the future; cancel instead to stop paying',
      offerControl: true,
    }
  }
  const maxDays = input.providerMaxPauseDays
  if (!Number.isInteger(maxDays) || maxDays <= 0) {
    return {
      ok: false,
      reason: 'the provider did not state a maximum pause length',
      offerControl: true,
    }
  }
  if (daysBetween(input.today, input.resumeOn) > maxDays) {
    return {
      ok: false,
      reason: `your payment provider allows a pause of at most ${maxDays} days`,
      offerControl: true,
    }
  }
  if (!Number.isInteger(input.resumesAmountMinor) || input.resumesAmountMinor <= 0) {
    return { ok: false, reason: 'the amount that resumes must be stated', offerControl: true }
  }
  const reminderDays = input.reminderDays ?? RESUME_REMINDER_DAYS
  const sendOn = addDays(input.resumeOn, -reminderDays)
  return {
    ok: true,
    resumeOn: input.resumeOn,
    limitsWhilePaused: 'free',
    deletesStoredOrPublished: false,
    refusesNewOverLimitWrites: true,
    retentionKeepsOwnSchedule: true,
    retentionLine: 'Your data keeps its usual retention schedule while paused.',
    screen: {
      resumeOn: input.resumeOn,
      resumesAmountMinor: input.resumesAmountMinor,
      chargedOn: input.resumeOn,
    },
    reminder: { to: 'billing-contact', sendOn: sendOn < input.today ? input.today : sendOn },
    maxResumeOn: addDays(input.today, maxDays),
  }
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

export type ResumeDecision =
  | {
      ok: true
      early: boolean
      /** Rule 3: the provider prorates an early resume and the app says so. */
      prorated: boolean
      statesProration: boolean
      endsPauseNow: true
    }
  | { ok: false; reason: string }

export function decideResume(input: {
  paused: boolean
  resumeOn: DayKey
  today: DayKey
  providerProrates: boolean
}): ResumeDecision {
  if (!input.paused) return { ok: false, reason: 'this subscription is not paused' }
  const early = input.today < input.resumeOn
  return {
    ok: true,
    early,
    prorated: early && input.providerProrates,
    statesProration: early && input.providerProrates,
    endsPauseNow: true,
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
