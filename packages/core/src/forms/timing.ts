/**
 * A time-limited form (TMF-001, spec 14.127).
 *
 * A form can carry a stated window per attempt: the limit is disclosed before
 * the respondent begins, the clock starts on the first interaction rather than
 * on page load (rule 2, because a slow connection must not spend a person's
 * minutes), the remaining time is visible throughout, and at expiry the form
 * submits what exists, marked as a timeout (rule 4).
 *
 * Two decisions this module pins down so the surface cannot drift from them:
 *
 * 1. The clock is server state. The start is recorded when the first answer
 *    arrives, so a refresh, a second tab or a closed page buys no time; this
 *    module only computes from that recorded start.
 * 2. A timed form never offers save-and-resume (rule 6). A resumable timed
 *    form is a contradiction: the draft would outlive the clock, and the
 *    second visit would have to either ignore the limit or refuse the draft
 *    the respondent trusted.
 *
 * Extensions (rule 5) are accommodation, and accommodation leaves a record:
 * the minutes granted are stored on the attempt, and the deadline moves by
 * exactly those minutes.
 */
import { FormError } from './model'

/** Stated window limits: a form is not a three-day exam, and not a stopwatch. */
export const TIMED_FORM_LIMITS = {
  minMinutes: 1,
  maxMinutes: 600,
} as const

/** One respondent's clock, as the server recorded it. */
export interface AttemptClock {
  /** Minutes this attempt was granted when it started (TMF-002 rule 2). */
  minutes: number
  /** When the first answer arrived, ISO UTC. Never the page load (rule 2). */
  startedAt: string
  /** Extra minutes the owner granted this attempt (rule 5); 0 when none. */
  extensionMinutes: number
}

/** How a response came to exist: the person sent it, or the clock did (rule 4). */
export type SubmittedBy = 'person' | 'timeout'

/** A window the owner may state: whole minutes inside the stated bounds. */
export function assertTimeLimitMinutes(value: number): number {
  if (
    !Number.isInteger(value) ||
    value < TIMED_FORM_LIMITS.minMinutes ||
    value > TIMED_FORM_LIMITS.maxMinutes
  )
    throw new FormError(
      'invalid_time_limit',
      `A time limit is ${TIMED_FORM_LIMITS.minMinutes} to ${TIMED_FORM_LIMITS.maxMinutes} whole minutes`,
    )
  return value
}

/** The clock as it starts: the granted minutes, the start instant, no extension yet. */
export function startAttempt(minutes: number, now: string): AttemptClock {
  return { minutes: assertTimeLimitMinutes(minutes), startedAt: now, extensionMinutes: 0 }
}

/** The instant the attempt expires: the start plus the granted and extended minutes. */
export function attemptDeadline(clock: AttemptClock): string {
  const total = (clock.minutes + Math.max(0, clock.extensionMinutes)) * 60_000
  return new Date(Date.parse(clock.startedAt) + total).toISOString()
}

export interface AttemptState {
  /** Whether the attempt may still be answered. */
  open: boolean
  /** Milliseconds left; 0 once expired. */
  remainingMs: number
  /** True at the deadline itself: the last second belongs to the person, not the clock. */
  expired: boolean
  deadline: string
}

/**
 * Where the attempt stands at `now`. Expiry is inclusive of the deadline
 * instant: a response that arrives exactly on the deadline is a timeout, so
 * the boundary cannot be argued either way by a slow network.
 */
export function attemptState(clock: AttemptClock, now: string): AttemptState {
  const deadline = attemptDeadline(clock)
  const remaining = Date.parse(deadline) - Date.parse(now)
  return {
    open: remaining > 0,
    remainingMs: Math.max(0, remaining),
    expired: remaining <= 0,
    deadline,
  }
}

/** Grant more minutes to one attempt (rule 5), returning the new clock. */
export function extendAttempt(clock: AttemptClock, minutes: number): AttemptClock {
  if (!Number.isInteger(minutes) || minutes < 1 || minutes > TIMED_FORM_LIMITS.maxMinutes)
    throw new FormError('invalid_extension', 'An extension is a whole number of minutes')
  return { ...clock, extensionMinutes: clock.extensionMinutes + minutes }
}

/**
 * Whether a response that arrived now should be marked as a timeout (rule 4).
 * The owner's inbox has to be able to tell an expired response from a
 * deliberate one, so this is stored on the row, not inferred later.
 */
export function submittedBy(state: AttemptState): SubmittedBy {
  return state.expired ? 'timeout' : 'person'
}

/**
 * A timed form refuses save-and-resume (rule 6). The refusal is at build time
 * and carries its reason, so the builder can say why the draft switch is off
 * instead of silently ignoring it.
 */
export function assertResumeAllowed(hasTimeLimit: boolean): void {
  if (hasTimeLimit)
    throw new FormError(
      'timed_form_no_resume',
      'A timed form cannot offer save and resume: the draft would outlive its clock',
    )
}

/**
 * The disclosure the respondent sees before starting (rule 1): the minutes,
 * what happens at zero, and that the clock cannot be paused. The words live in
 * the catalog; this returns the numbers the sentence needs.
 */
export function startDisclosure(minutes: number): {
  minutes: number
  atZero: 'submit-current-answers'
  pausable: false
} {
  return {
    minutes: assertTimeLimitMinutes(minutes),
    atZero: 'submit-current-answers',
    pausable: false,
  }
}

/**
 * Whether the countdown should start reading as a warning. Rule 3: no colour
 * alarm until the final stated stretch, one minute by default.
 */
export function inFinalStretch(state: AttemptState, stretchMinutes = 1): boolean {
  if (state.expired) return false
  return state.remainingMs <= stretchMinutes * 60_000
}
