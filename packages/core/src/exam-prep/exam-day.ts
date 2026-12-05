/**
 * Learning HUB: the exam-day card (ARE-083).
 *
 * One small surface for the day itself: when to arrive, when it starts, what is
 * allowed in the room, and what to do once it is over. The times come from the
 * date's own stored zone, never the device's, so a learner who travels does not
 * see the exam shift under them.
 */

export type ExamDayState = 'upcoming' | 'post-exam'

export interface ExamDayInput {
  /** The exam start as an instant with its offset, e.g. 2026-12-05T09:00:00+02:00. */
  startInstant: string
  /** The IANA zone the date was stored in, carried for display. */
  zone: string
  /** Minutes before the start to arrive. Default 30. */
  arrivalLeadMinutes?: number
  /** Free text, shown exactly as the learner wrote it (rule 3). */
  materialsNote?: string | null
  /** Now, as an instant. */
  now: string
  /** Whether a prep plan exists for this date, for the final-day state. */
  hasPrepPlan?: boolean
}

export interface ExamDayTimeline {
  zone: string
  startInstant: string
  /** Start minus the arrival lead, computed on the stored instant. */
  arrivalInstant: string
  materialsNote: string | null
  /** Switches at the start instant (rule 4). */
  state: ExamDayState
  /** True in the post-exam state: offer to record the result (ARE-084). */
  offerRecordResult: boolean
  /** True when a plan exists, so the card can show its final-day state. */
  planFinalDay: boolean
}

const DEFAULT_LEAD_MINUTES = 30

function shiftMinutes(instant: string, minutes: number): string {
  const at = Date.parse(instant)
  if (Number.isNaN(at)) return instant
  return new Date(at - minutes * 60_000).toISOString()
}

/**
 * The exam-day timeline (ARE-083). The state flips at the start instant itself,
 * not at midnight, and the post-exam state carries the record-result offer so
 * the card never leaves the learner with nothing to do after the exam.
 */
export function examDayTimeline(input: ExamDayInput): ExamDayTimeline {
  const lead = Number.isFinite(input.arrivalLeadMinutes as number)
    ? Math.max(0, Math.floor(input.arrivalLeadMinutes as number))
    : DEFAULT_LEAD_MINUTES
  const start = Date.parse(input.startInstant)
  const now = Date.parse(input.now)
  const started = !Number.isNaN(start) && !Number.isNaN(now) && now >= start
  const note = input.materialsNote?.trim()
  return {
    zone: input.zone,
    startInstant: input.startInstant,
    arrivalInstant: shiftMinutes(input.startInstant, lead),
    materialsNote: note && note.length > 0 ? (input.materialsNote ?? null) : null,
    state: started ? 'post-exam' : 'upcoming',
    offerRecordResult: started,
    planFinalDay: input.hasPrepPlan === true,
  }
}

/**
 * Recording the outcome of a real exam (ARE-084).
 *
 * Manual and optional, and never scraped: the learner types what happened. The
 * record sits beside the practice attempts for the same profile and changes
 * none of them, and it stays private unless the learner shares it.
 */

export type ResultProblem = 'score_text_too_long' | 'nothing_recorded' | 'not_started'

export interface ResultRecordInput {
  examDateId: string
  /** What the learner typed, e.g. "78%" or "Grade B". Free text by design. */
  scoreText?: string | null
  /** Optional pass state; some exams report only a band. */
  passed?: boolean | null
  recordedAt: string
  /** The exam start, so a result cannot be recorded before the exam begins. */
  startInstant: string
  /** Whether the learner shared the record into a workspace. Default false. */
  shared?: boolean
}

export interface ResultRecord {
  examDateId: string
  scoreText: string | null
  passed: boolean | null
  recordedAt: string
  shared: boolean
  /** Always true: the record is one personal data point, not a statistic. */
  calibrationIsSinglePoint: true
}

export const RESULT_SCORE_MAX_LENGTH = 120

/** Problems with a result record, or an empty list when it is valid. */
export function validateResultRecord(input: ResultRecordInput): ResultProblem[] {
  const problems: ResultProblem[] = []
  const text = input.scoreText?.trim() ?? ''
  const hasPassed = input.passed === true || input.passed === false
  if (text.length === 0 && !hasPassed) problems.push('nothing_recorded')
  if (text.length > RESULT_SCORE_MAX_LENGTH) problems.push('score_text_too_long')
  const start = Date.parse(input.startInstant)
  const at = Date.parse(input.recordedAt)
  if (!Number.isNaN(start) && !Number.isNaN(at) && at < start) problems.push('not_started')
  return problems
}

/** Builds the record the exam date stores, or null when it is not valid. */
export function buildResultRecord(input: ResultRecordInput): ResultRecord | null {
  if (validateResultRecord(input).length > 0) return null
  const text = input.scoreText?.trim() ?? ''
  return {
    examDateId: input.examDateId,
    scoreText: text.length > 0 ? (input.scoreText ?? null) : null,
    passed: input.passed === true || input.passed === false ? input.passed : null,
    recordedAt: input.recordedAt,
    shared: input.shared === true,
    calibrationIsSinglePoint: true,
  }
}
