/**
 * Decision records (spec 22/21 REL-2304).
 *
 * When the app does not do something, it records why, from a closed set of
 * reasons. An outcome without a reason is refused: "blocked" alone cannot be
 * told apart from a bug, and support cannot answer a user who asks why.
 *
 * The record holds a code, not a sentence. The sentence is a translation of
 * the code (REL-105), so the same decision reads the same way in every
 * language and a support script can match on the code.
 */

export const DECISION_CODES = [
  'budget-exhausted',
  'flag-off',
  'kill-switch',
  'permission-missing',
  'rate-limited',
  'offline',
  'conflict',
  'validation-failed',
  'provider-unavailable',
  'manual-mode',
  'quota-reached',
  'unsupported-version',
  'retention-expired',
] as const

export type DecisionCode = (typeof DECISION_CODES)[number]

export const DECISION_OUTCOMES = ['allowed', 'blocked', 'degraded'] as const
export type DecisionOutcome = (typeof DECISION_OUTCOMES)[number]

export interface DecisionInput {
  readonly code: DecisionCode
  /** What the decision was about, as a token: `review.grade`, `update.check`. */
  readonly subject: string
  readonly outcome: DecisionOutcome
  /** ISO instant; defaults to now when the caller does not pass one. */
  readonly at?: string
  /** At most three scalar tokens, scrubbed. Never content. */
  readonly detail?: string
}

export interface DecisionRecord {
  readonly code: DecisionCode
  readonly subject: string
  readonly outcome: DecisionOutcome
  readonly at: string
  readonly detail?: string
}

const SUBJECT_PATTERN = /^[a-z][a-z0-9]*(\.[a-z][a-z0-9]*){1,3}$/
const MAX_DETAIL_LENGTH = 80
const EMAIL_RE = /[^\s@]+@[^\s@]+\.[^\s@]+/
const SECRET_RE = /(password|secret|token|api[-_]?key|authorization)\s*[=:]\s*\S+/i

/** Strip anything that looks like a person or a credential from a detail. */
export function scrubDecisionDetail(detail: string): string {
  return detail
    .replace(EMAIL_RE, '<redacted>')
    .replace(SECRET_RE, '<redacted>')
    .replace(/[^A-Za-z0-9._:/+-]/g, '')
    .slice(0, MAX_DETAIL_LENGTH)
}

/**
 * Record one decision. Throws on a code or outcome outside the closed set, or a
 * subject that is not a token: a record nobody can group by is not a record.
 */
export function recordDecision(input: DecisionInput): DecisionRecord {
  if (!DECISION_CODES.includes(input.code)) {
    throw new Error(`Unknown decision code "${String(input.code)}"`)
  }
  if (!DECISION_OUTCOMES.includes(input.outcome)) {
    throw new Error(`Unknown decision outcome "${String(input.outcome)}"`)
  }
  if (!SUBJECT_PATTERN.test(input.subject)) {
    throw new Error(`Decision subject "${input.subject}" is not a dotted token`)
  }
  const at = input.at ?? new Date().toISOString()
  const record: DecisionRecord = {
    code: input.code,
    subject: input.subject,
    outcome: input.outcome,
    at,
  }
  if (input.detail) {
    const detail = scrubDecisionDetail(input.detail)
    return detail ? { ...record, detail } : record
  }
  return record
}

/** The message key a UI renders for a decision code. */
export function decisionMessageKey(code: DecisionCode): string {
  return `decision.${code}`
}

export interface DecisionExplanation {
  readonly key: string
  readonly code: DecisionCode
  readonly outcome: DecisionOutcome
  /** True when the user can do something about it, which decides the action. */
  readonly actionable: boolean
}

/**
 * What a screen shows for a record: the message key, and whether to offer an
 * action. The action itself is chosen by the UI from the code, never invented.
 */
export function explainDecision(record: DecisionRecord): DecisionExplanation {
  const actionable: DecisionCode[] = [
    'budget-exhausted',
    'permission-missing',
    'rate-limited',
    'offline',
    'conflict',
    'validation-failed',
    'quota-reached',
    'unsupported-version',
  ]
  return {
    key: decisionMessageKey(record.code),
    code: record.code,
    outcome: record.outcome,
    actionable: actionable.includes(record.code),
  }
}
