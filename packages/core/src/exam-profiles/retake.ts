/**
 * Retake rules (spec 24/03 ARE-033). Pure: the caller passes the sittings and the clock.
 *
 * A profile says whether the same paper can be sat again straight away, only after a wait, or only
 * a few times in a day. The server asks this module before it assembles a paper, so the limit holds
 * whatever the client does. "Day" is a rolling 24 hours, not a calendar day: a calendar day needs
 * the learner's timezone, and the server must not depend on one the client supplies.
 */
import type { ExamRetakePolicy } from './types'

export const MIN_RETAKE_HOURS = 1
export const MAX_RETAKE_HOURS = 168
export const MIN_RETAKES_PER_DAY = 1
export const MAX_RETAKES_PER_DAY = 50

const HOUR_MS = 3_600_000
const DAY_MS = 24 * HOUR_MS
const MINUTE_MS = 60_000

/** The part of a stored sitting the rule reads. */
export interface RetakeSitting {
  startedAt: string
  /** Null while the sitting is open. */
  submittedAt: string | null
}

export type RetakeVerdict =
  | { allowed: true }
  | {
      allowed: false
      reason: 'cooldown' | 'max_per_day'
      /** Whole minutes until the next sitting may start, rounded up, at least 1. */
      retryAfterMinutes: number
    }

/** Null when the policy is well formed, otherwise the violated rule. */
export function retakePolicyProblem(
  policy: ExamRetakePolicy,
): 'retake_hours_invalid' | 'retake_per_day_invalid' | null {
  if (policy.kind === 'cooldown') {
    const h = policy.hours
    return Number.isInteger(h) && h >= MIN_RETAKE_HOURS && h <= MAX_RETAKE_HOURS
      ? null
      : 'retake_hours_invalid'
  }
  if (policy.kind === 'max_per_day') {
    const n = policy.perDay
    return Number.isInteger(n) && n >= MIN_RETAKES_PER_DAY && n <= MAX_RETAKES_PER_DAY
      ? null
      : 'retake_per_day_invalid'
  }
  return null
}

const retryIn = (untilMs: number, nowMs: number) =>
  Math.max(1, Math.ceil((untilMs - nowMs) / MINUTE_MS))

/**
 * May a sitting of this profile start now? An absent policy is unlimited. A policy that fails
 * {@link retakePolicyProblem} is treated as unlimited here rather than locking a learner out of a
 * paper because of a bad stored value; the editor and the save route refuse such a value.
 */
export function checkRetake(
  policy: ExamRetakePolicy | undefined,
  sittings: readonly RetakeSitting[],
  nowMs: number,
): RetakeVerdict {
  if (!policy || policy.kind === 'unlimited' || retakePolicyProblem(policy)) {
    return { allowed: true }
  }
  if (policy.kind === 'cooldown') {
    // The wait runs from the end of the last closed sitting. An open sitting has no end yet.
    const ends = sittings
      .map((s) => (s.submittedAt === null ? NaN : Date.parse(s.submittedAt)))
      .filter((ms) => Number.isFinite(ms))
    if (ends.length === 0) return { allowed: true }
    const readyAt = Math.max(...ends) + policy.hours * HOUR_MS
    return readyAt <= nowMs
      ? { allowed: true }
      : { allowed: false, reason: 'cooldown', retryAfterMinutes: retryIn(readyAt, nowMs) }
  }
  const starts = sittings
    .map((s) => Date.parse(s.startedAt))
    .filter((ms) => Number.isFinite(ms) && ms > nowMs - DAY_MS && ms <= nowMs)
    .sort((a, b) => a - b)
  if (starts.length < policy.perDay) return { allowed: true }
  // The sitting that frees a slot is the one that leaves the window first.
  const frees = starts[starts.length - policy.perDay]! + DAY_MS
  return { allowed: false, reason: 'max_per_day', retryAfterMinutes: retryIn(frees, nowMs) }
}
