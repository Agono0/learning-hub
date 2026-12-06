/**
 * Course exam attempts (spec LMS-223 to LMS-226). Pure rules: validating a recorded attempt,
 * the pass mark, retake cooldown and limits, best and latest labels, and the review lines.
 * `passed` is decided once at record time and stored, so a later pass mark change never rewrites it.
 */

export interface ExamAttemptInput {
  /** A fraction from 0 to 1. */
  score: number
  /** One number per question in the order shown, each from 0 to 1. */
  results: number[]
  questionCount: number
  /** ISO time in UTC, ending in Z. */
  takenAt: string
}

export type AttemptError =
  | { code: 'score_out_of_range' }
  | { code: 'results_length'; expected: number; got: number }
  | { code: 'result_out_of_range'; index: number }
  | { code: 'bad_time' }

const UTC_ISO = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(\.\d+)?Z$/

export function validateAttempt(a: ExamAttemptInput): AttemptError | null {
  if (!Number.isFinite(a.score) || a.score < 0 || a.score > 1) return { code: 'score_out_of_range' }
  if (a.results.length !== a.questionCount) {
    return { code: 'results_length', expected: a.questionCount, got: a.results.length }
  }
  const bad = a.results.findIndex((r) => !Number.isFinite(r) || r < 0 || r > 1)
  if (bad >= 0) return { code: 'result_out_of_range', index: bad }
  if (!UTC_ISO.test(a.takenAt) || Number.isNaN(Date.parse(a.takenAt))) return { code: 'bad_time' }
  return null
}

/** A pass mark is a fraction above 0 and up to 1. A course with none shows a score only. */
export function validPassMark(mark: number): boolean {
  return Number.isFinite(mark) && mark > 0 && mark <= 1
}

/** A score equal to the pass mark passes. With no mark the result is null: never pass or fail. */
export function decidePassed(score: number, passMark: number | null): boolean | null {
  if (passMark === null) return null
  return score >= passMark
}

export interface StoredAttempt {
  id: string
  score: number
  passed: boolean | null
  takenAt: string
}

/** Best is the highest score, ties go to the earlier attempt; latest is the newest by time. */
export function bestAndLatest(attempts: StoredAttempt[]): {
  best: StoredAttempt | null
  latest: StoredAttempt | null
} {
  if (attempts.length === 0) return { best: null, latest: null }
  const byTime = attempts.slice().sort((a, b) => Date.parse(a.takenAt) - Date.parse(b.takenAt))
  let best = byTime[0]!
  for (const a of byTime) if (a.score > best.score) best = a
  return { best, latest: byTime[byTime.length - 1]! }
}

export interface RetakePolicy {
  /** Off by default (null). */
  cooldownMs: number | null
  /** No limit unless the author sets one. */
  maxAttempts: number | null
}

export type RetakeDecision =
  | { allowed: true; attemptsLeft: number | null }
  | { allowed: false; reason: 'cooldown'; waitMs: number; message: string }
  | { allowed: false; reason: 'limit'; limit: number; message: string }

function words(ms: number): string {
  const min = Math.ceil(ms / 60_000)
  if (min < 60) return `${min} minute${min === 1 ? '' : 's'}`
  const h = Math.ceil(min / 60)
  return `${h} hour${h === 1 ? '' : 's'}`
}

export function canRetake(
  attempts: StoredAttempt[],
  policy: RetakePolicy,
  now: number,
): RetakeDecision {
  if (policy.maxAttempts !== null && attempts.length >= policy.maxAttempts) {
    return {
      allowed: false,
      reason: 'limit',
      limit: policy.maxAttempts,
      message: `This exam allows ${policy.maxAttempts} attempts and you have used them.`,
    }
  }
  if (policy.cooldownMs !== null && attempts.length > 0) {
    const last = Math.max(...attempts.map((a) => Date.parse(a.takenAt)))
    const waitMs = last + policy.cooldownMs - now
    if (waitMs > 0) {
      return {
        allowed: false,
        reason: 'cooldown',
        waitMs,
        message: `You can retake this exam in ${words(waitMs)}. The course asks for a gap between attempts.`,
      }
    }
  }
  return {
    allowed: true,
    attemptsLeft: policy.maxAttempts === null ? null : policy.maxAttempts - attempts.length,
  }
}

/**
 * The catalog key and params for a blocked retake, so the screen says it in the reader's language.
 * `message` on the decision stays as the English text for callers with no catalog.
 */
export function retakeNoticeKey(
  d: RetakeDecision,
): { key: string; params: Record<string, number> } | null {
  if (d.allowed) return null
  if (d.reason === 'limit') return { key: 'l9.exam.retake.limit', params: { n: d.limit } }
  const min = Math.ceil(d.waitMs / 60_000)
  return min < 60
    ? { key: 'l9.exam.retake.cooldownMinutes', params: { n: min } }
    : { key: 'l9.exam.retake.cooldownHours', params: { n: Math.ceil(min / 60) } }
}

/** The catalog key and parameters for the line shown before starting. */
export function attemptLimitNoticeKey(policy: RetakePolicy): {
  key: string
  params?: Record<string, number>
} {
  return policy.maxAttempts === null
    ? { key: 'l9.exam.limit.none' }
    : { key: 'l9.exam.limit.some', params: { n: policy.maxAttempts } }
}

/**
 * The line shown before starting, so a limit is known up front. Pass the reader's translator and it
 * comes back in their language; without one (the CLI, the headless server) it is the English sentence.
 */
export function attemptLimitNotice(
  policy: RetakePolicy,
  t?: (key: string, params?: Record<string, number>) => string,
): string {
  const { key, params } = attemptLimitNoticeKey(policy)
  if (t) return t(key, params)
  return policy.maxAttempts === null
    ? 'You can take this exam as many times as you like.'
    : `You have ${policy.maxAttempts} attempts for this exam.`
}

export interface ReviewLine {
  index: number
  status: 'correct' | 'missed' | 'partial' | 'removed'
  fraction?: number
  questionId: string | null
  unitId?: string | null
}

/** One review line per result, in order. A question removed from the bank is shown as removed. */
export function reviewAttempt(
  results: number[],
  questionIds: (string | null)[],
  unitOf: (questionId: string) => string | null,
  inBank: (questionId: string) => boolean,
): ReviewLine[] {
  return results.map((r, index) => {
    const questionId = questionIds[index] ?? null
    if (questionId === null || !inBank(questionId)) {
      return { index, status: 'removed', questionId }
    }
    if (r >= 1) return { index, status: 'correct', questionId }
    if (r <= 0) return { index, status: 'missed', questionId, unitId: unitOf(questionId) }
    return { index, status: 'partial', fraction: r, questionId, unitId: unitOf(questionId) }
  })
}

/** Proposal in LMS-226: a review is available for 90 days. */
export const REVIEW_DAYS = 90

export function reviewAvailable(takenAt: string, now: number): boolean {
  return now - Date.parse(takenAt) < REVIEW_DAYS * 86_400_000
}
