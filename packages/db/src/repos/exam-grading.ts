/**
 * Exam grading lifecycle (spec 24/04 ARE-040, ARE-053, ARE-054, ARE-058).
 *
 * The rules live in `@learning-hub/core/exam-sim` (`grading-pipeline.ts`); this
 * file stores them. Invariants kept here:
 * - an attempt is graded once and every later correction writes the next
 *   result version beside the old one, so nothing a learner saw is rewritten;
 * - the pipeline state moves through the core state machine, so an attempt that
 *   already finished cannot be graded again by accident;
 * - every grading-relevant event lands in the append-only log with a server
 *   timestamp, which is what makes a disputed cutoff decidable later (ARE-058).
 */
import { asc, desc, eq } from 'drizzle-orm'
import {
  type GradingState,
  type QuestionResult,
  type ResultReason,
  type ScoreOverride,
  type SectionScore,
  latestResultVersion,
  nextGradingState,
  nextResultVersion,
  regradeNote,
  validateOverride,
} from '@learning-hub/core/exam-sim'
import { getDb, type LearningHubDB } from '../client'
import { ValidationError } from '../review-service'
import { examAttemptLog, examAttempts, examResultVersions, examScoreOverrides } from '../schema'
import { withTransaction } from '../transaction'

export interface ExamGradingOptions {
  db?: LearningHubDB
  now?: Date
}

const nowIso = (opts: ExamGradingOptions) => (opts.now ?? new Date()).toISOString()

function assertAttempt(db: LearningHubDB, attemptId: number) {
  const row = db.select().from(examAttempts).where(eq(examAttempts.id, attemptId)).get()
  if (!row) throw new ValidationError(`exam attempt ${attemptId} does not exist`)
  return row
}

function appendLog(
  db: Pick<LearningHubDB, 'insert'>,
  attemptId: number,
  event: string,
  detail: string,
  at: string,
): void {
  db.insert(examAttemptLog).values({ attemptId, event, detail, at }).run()
}

/** Current pipeline state of an attempt, as stored. */
export function gradingStateOf(attemptId: number, opts: ExamGradingOptions = {}): GradingState {
  const db = opts.db ?? getDb()
  const row = assertAttempt(db, attemptId)
  return (row.gradingState ?? 'submitted') as GradingState
}

/** Start a grading run; refused when the attempt is already graded. */
export function startGrading(attemptId: number, opts: ExamGradingOptions = {}): GradingState {
  const db = opts.db ?? getDb()
  const row = assertAttempt(db, attemptId)
  const at = nowIso(opts)
  const next = nextGradingState((row.gradingState ?? 'submitted') as GradingState, 'start')
  db.update(examAttempts)
    .set({ gradingState: next, gradingError: null, updatedAt: at })
    .where(eq(examAttempts.id, attemptId))
    .run()
  appendLog(db, attemptId, 'grading_started', `from ${row.gradingState ?? 'submitted'}`, at)
  return next
}

export interface FinishGradingInput {
  score: SectionScore
  questions: readonly QuestionResult[]
  note?: string
  reason?: ResultReason
}

/**
 * Write a result version and mark the attempt graded. The version number is
 * computed from the stored versions, so a regrade can never overwrite the
 * result a learner already saw (ARE-053 rule 2).
 */
export function finishGrading(
  attemptId: number,
  input: FinishGradingInput,
  opts: ExamGradingOptions = {},
): { version: number; score: SectionScore } {
  const db = opts.db ?? getDb()
  const row = assertAttempt(db, attemptId)
  const at = nowIso(opts)
  const state = (row.gradingState ?? 'submitted') as GradingState
  const reason: ResultReason = input.reason ?? 'initial'
  // A regrade writes a new version from `graded`; a first run comes from grading.
  const from = reason === 'initial' ? nextGradingState(state, 'finish') : 'graded'
  const versions = db
    .select({ version: examResultVersions.version })
    .from(examResultVersions)
    .where(eq(examResultVersions.attemptId, attemptId))
    .all()
  const version = nextResultVersion(versions)
  withTransaction((tx) => {
    tx.insert(examResultVersions)
      .values({
        attemptId,
        version,
        reason,
        score: JSON.stringify(input.score),
        questions: JSON.stringify(input.questions),
        note: input.note ?? '',
        createdAt: at,
      })
      .run()
    tx.update(examAttempts)
      .set({ gradingState: from, gradedAt: at, gradingError: null, updatedAt: at })
      .where(eq(examAttempts.id, attemptId))
      .run()
    appendLog(
      tx as unknown as LearningHubDB,
      attemptId,
      reason === 'initial' ? 'graded' : 'regraded',
      `version ${version}`,
      at,
    )
  }, db)
  return { version, score: input.score }
}

/** Record a failed run; the answers stay and the attempt can be graded again. */
export function failGrading(
  attemptId: number,
  error: string,
  opts: ExamGradingOptions = {},
): GradingState {
  const db = opts.db ?? getDb()
  const row = assertAttempt(db, attemptId)
  const at = nowIso(opts)
  const next = nextGradingState((row.gradingState ?? 'submitted') as GradingState, 'fail')
  db.update(examAttempts)
    .set({ gradingState: next, gradingError: error, updatedAt: at })
    .where(eq(examAttempts.id, attemptId))
    .run()
  appendLog(db, attemptId, 'failed', error, at)
  return next
}

/** Every result version of an attempt, oldest first, so history stays readable. */
export function listResultVersions(attemptId: number, opts: ExamGradingOptions = {}) {
  const db = opts.db ?? getDb()
  return db
    .select()
    .from(examResultVersions)
    .where(eq(examResultVersions.attemptId, attemptId))
    .orderBy(asc(examResultVersions.version))
    .all()
}

/** The version a learner sees: the newest one. */
export function currentResultVersion(attemptId: number, opts: ExamGradingOptions = {}) {
  const versions = listResultVersions(attemptId, opts)
  return latestResultVersion(versions)
}

export interface OverrideInput extends ScoreOverride {
  /** The rescored total and outcomes, computed by the caller through the core. */
  score: SectionScore
  questions: readonly QuestionResult[]
}

/**
 * Record a teacher override as a new result version (ARE-054). The reason is
 * required, so a mark that differs from the machine grade is always explainable
 * to the learner, and the old version stays readable.
 */
export function overrideQuestion(
  attemptId: number,
  input: OverrideInput,
  opts: ExamGradingOptions = {},
): { version: number; score: SectionScore } {
  const db = opts.db ?? getDb()
  assertAttempt(db, attemptId)
  const bad = validateOverride(input)
  if (bad) throw new ValidationError(bad)
  const at = nowIso(opts)
  const versions = db
    .select({ version: examResultVersions.version })
    .from(examResultVersions)
    .where(eq(examResultVersions.attemptId, attemptId))
    .all()
  const version = nextResultVersion(versions)
  withTransaction((tx) => {
    tx.insert(examResultVersions)
      .values({
        attemptId,
        version,
        reason: 'teacher_override',
        score: JSON.stringify(input.score),
        questions: JSON.stringify(input.questions),
        note: input.reason,
        createdAt: at,
      })
      .run()
    tx.insert(examScoreOverrides)
      .values({
        attemptId,
        resultVersion: version,
        stableId: input.stableId,
        credit: String(input.credit),
        reason: input.reason,
        createdAt: at,
      })
      .run()
    appendLog(
      tx as unknown as LearningHubDB,
      attemptId,
      'overridden',
      `${input.stableId}: ${input.reason}`,
      at,
    )
  }, db)
  return { version, score: input.score }
}

/** The note the learner reads after a regrade changed their score. */
export function noteForRegrade(before: SectionScore, after: SectionScore): string {
  return regradeNote(before, after)
}

/** Every override recorded on an attempt, newest last. */
export function listOverrides(attemptId: number, opts: ExamGradingOptions = {}) {
  const db = opts.db ?? getDb()
  return db
    .select()
    .from(examScoreOverrides)
    .where(eq(examScoreOverrides.attemptId, attemptId))
    .orderBy(asc(examScoreOverrides.id))
    .all()
}

/** Append one event to the attempt log (ARE-058). */
export function appendAttemptEvent(
  attemptId: number,
  event: string,
  detail = '',
  opts: ExamGradingOptions = {},
): void {
  const db = opts.db ?? getDb()
  const at = nowIso(opts)
  appendLog(db, attemptId, event, detail, at)
}

/** The attempt log, oldest first: what a disputed cutoff is decided from. */
export function listAttemptLog(attemptId: number, opts: ExamGradingOptions = {}) {
  const db = opts.db ?? getDb()
  return db
    .select()
    .from(examAttemptLog)
    .where(eq(examAttemptLog.attemptId, attemptId))
    .orderBy(asc(examAttemptLog.id))
    .all()
}

/** The newest log rows, for the details expander on the attempt page. */
export function recentAttemptLog(attemptId: number, limit = 20, opts: ExamGradingOptions = {}) {
  const db = opts.db ?? getDb()
  return db
    .select()
    .from(examAttemptLog)
    .where(eq(examAttemptLog.attemptId, attemptId))
    .orderBy(desc(examAttemptLog.id))
    .limit(limit)
    .all()
}
