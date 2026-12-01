/**
 * A timed run and what happens when it ends mid-way (spec LMS-173). The limit is captured on the
 * run when it starts, so a resume reads the run rather than the accommodation: withdrawing the
 * accommodation later never shortens a run already recorded. An interrupted attempt is never a
 * zero and never a fail.
 */
import { roundMark } from '../grading/rounding'
import type { RoundingRule } from '../grading/scale'
import { extendedLimitSeconds, type AccommodationFactor } from './accommodations'

export const RESUME_WINDOW_SECONDS = 15 * 60

export type RunState = 'running' | 'submitted' | 'interrupted'

export interface AttemptRun {
  id: string
  attemptId: string
  /** Epoch milliseconds. */
  startedAt: number
  /** Captured at start, including any accommodation, and never recomputed. */
  limitSeconds: number
  state: RunState
  interruptedAt: number | null
  /** True when the limit came from an accommodation, kept for statistics only, never for the UI. */
  accommodated: boolean
}

/** A run starts with its limit already decided, so nothing later can move it. */
export function captureRun(input: {
  id: string
  attemptId: string
  baseSeconds: number
  factor?: AccommodationFactor | null
  now: number
  rule?: RoundingRule
}): AttemptRun {
  return {
    id: input.id,
    attemptId: input.attemptId,
    startedAt: input.now,
    limitSeconds: extendedLimitSeconds(input.baseSeconds, input.factor ?? null, input.rule),
    state: 'running',
    interruptedAt: null,
    accommodated: Boolean(input.factor),
  }
}

/** Remaining time comes from the run's own start and limit. */
export function remainingSeconds(run: AttemptRun, now: number): number {
  const elapsed = Math.floor((now - run.startedAt) / 1000)
  return Math.max(0, run.limitSeconds - Math.max(0, elapsed))
}

export function interruptRun(run: AttemptRun, now: number): AttemptRun {
  if (run.state !== 'running') return run
  return { ...run, state: 'interrupted', interruptedAt: now }
}

export type ResumeResult =
  | { ok: true; run: AttemptRun; remainingSeconds: number }
  | { ok: false; code: 'not_interrupted' | 'window_closed' }

/**
 * Resume within the stated window. The remaining time is the run's own, so an accommodated learner
 * gets the rest of their extended limit and nothing extra, and a withdrawal in between changes
 * nothing because the limit is already on the record.
 */
export function resumeRun(run: AttemptRun, now: number): ResumeResult {
  if (run.state !== 'interrupted' || run.interruptedAt === null) {
    return { ok: false, code: 'not_interrupted' }
  }
  if (now - run.interruptedAt > RESUME_WINDOW_SECONDS * 1000) {
    return { ok: false, code: 'window_closed' }
  }
  const resumed: AttemptRun = { ...run, state: 'running' }
  return { ok: true, run: resumed, remainingSeconds: remainingSeconds(resumed, now) }
}

/**
 * A run that cannot be resumed keeps its record as interrupted, and the learner is offered a fresh
 * run under the same limit. The interrupted attempt is recorded separately.
 */
export function freshRunAfterInterrupt(
  run: AttemptRun,
  input: { id: string; now: number },
): AttemptRun {
  return {
    id: input.id,
    attemptId: run.attemptId,
    startedAt: input.now,
    limitSeconds: run.limitSeconds,
    state: 'running',
    interruptedAt: null,
    accommodated: run.accommodated,
  }
}

/**
 * Only a submitted run feeds a completion rule. An interrupted attempt is recorded on its own and
 * never becomes a zero, so a dropped connection cannot fail a learner.
 */
export function feedsCompletion(state: RunState): boolean {
  return state === 'submitted'
}

/** Rounding is applied once when the limit is captured, by the rule in LMS-152. */
export function roundLimit(seconds: number, rule: RoundingRule): number {
  return roundMark(seconds, rule)
}
