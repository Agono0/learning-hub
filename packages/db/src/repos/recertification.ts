/**
 * Bulk re-certification (spec LMS-137). Staff re-issue every certificate whose course has changed
 * and whose newest completion audit is current and complete. A preview counts first and changes
 * nothing. A run goes through certificates in id order, at most RECERT_BATCH per call. Each
 * re-issue is the single `reissue` (own transaction, own history row, own audit-log row), so one
 * that fails does not stop the others. Running again is safe: a certificate already on the
 * current content reads as "current" and is left alone. A run can be stopped between batches and
 * carried on, and its summary is one audit-log row with the counts. Who acts comes from the
 * session and is passed in by the route.
 */
import { and, asc, eq, gt } from 'drizzle-orm'
import {
  RECERT_BATCH,
  addOutcome,
  batchesFor,
  displayState,
  emptyCounts,
  type RecertCounts,
  type RecertFailureCode,
  type RecertOutcome,
  type RecertPreview,
} from '@learning-hub/core/courses'
import { getDb, type LearningHubDB } from '../client'
import { certificateAuditLog, certificates, recertificationRuns } from '../schema'
import { reissue, reissueVerdict, type LifecycleError } from './certificate-lifecycle'

type Actor = { id: string; role: string }
type Reissue = typeof reissue

export type RecertError =
  | { code: 'unknown_run' }
  | { code: 'already_running'; runId: number }
  | { code: 'not_running' }
  | { code: 'nothing_to_do' }

type Result<T> = { ok: true; value: T } | { ok: false; error: RecertError }

export interface RecertRunView {
  id: number
  courseId: number | null
  state: 'running' | 'stopped' | 'done'
  startedAt: number
  finishedAt: number | null
  counts: RecertCounts
}

function view(row: typeof recertificationRuns.$inferSelect): RecertRunView {
  return {
    id: row.id,
    courseId: row.courseId,
    state: row.state,
    startedAt: row.startedAt,
    finishedAt: row.finishedAt,
    counts: JSON.parse(row.countsJson) as RecertCounts,
  }
}

function scope(courseId: number | null, after = 0) {
  return courseId === null
    ? gt(certificates.id, after)
    : and(gt(certificates.id, after), eq(certificates.courseId, courseId))
}

/**
 * Every refusal the lifecycle can give, mapped to the reason the preview names. The map is total
 * over `LifecycleError` on purpose: a new refusal code cannot compile until someone decides which
 * sentence the sheet shows for it. `bad_reason`, `bad_period` and `not_expired` are refusals a bulk
 * re-issue cannot mean, and `error` is the sentence the catalog already carried for exactly that
 * (#6386).
 */
const FAILURE_CODE: Record<
  Exclude<LifecycleError['code'], 'nothing_changed'>,
  RecertFailureCode
> = {
  no_certificate: 'no_certificate',
  revoked: 'revoked',
  audit_missing: 'audit_missing',
  audit_stale: 'audit_stale',
  audit_incomplete: 'audit_incomplete',
  unknown_course: 'unknown_course',
  bad_reason: 'error',
  bad_period: 'error',
  not_expired: 'error',
}

function classify(
  row: typeof certificates.$inferSelect,
  now: number,
  db: LearningHubDB,
): RecertOutcome {
  if (row.state === 'revoked' || displayState(row.state, row.expiresAt, now) === 'expired') {
    return { kind: 'skipped' }
  }
  const v = reissueVerdict(row.courseId, row.userId, db)
  if (v.ok) return { kind: 'reissued' }
  if (v.error.code === 'nothing_changed') return { kind: 'current' }
  return { kind: 'failed', code: FAILURE_CODE[v.error.code] }
}

/** Counts what a run would do, and changes nothing. */
export function previewRecertification(
  courseId: number | null = null,
  now: number = Date.now(),
  db: LearningHubDB = getDb(),
): RecertPreview {
  const rows = db
    .select()
    .from(certificates)
    .where(scope(courseId))
    .orderBy(asc(certificates.id))
    .all()
  const out: RecertPreview = {
    wouldReissue: 0,
    wouldFail: 0,
    alreadyCurrent: 0,
    skipped: 0,
    total: rows.length,
    failures: {},
    batches: batchesFor(rows.length),
  }
  for (const row of rows) {
    const o = classify(row, now, db)
    if (o.kind === 'reissued') out.wouldReissue += 1
    else if (o.kind === 'current') out.alreadyCurrent += 1
    else if (o.kind === 'skipped') out.skipped += 1
    else {
      out.wouldFail += 1
      out.failures[o.code] = (out.failures[o.code] ?? 0) + 1
    }
  }
  return out
}

function summaryLog(
  db: LearningHubDB,
  run: RecertRunView,
  actor: Actor,
  action: string,
  now: number,
) {
  db.insert(certificateAuditLog)
    .values({
      at: now,
      actorId: actor.id,
      actorRole: actor.role,
      // A summary row belongs to the run, not to one course. It points at the first course in scope.
      courseId: summaryCourse(db, run),
      ruleVersion: null,
      action,
      summaryJson: JSON.stringify({ runId: run.id, state: run.state, ...run.counts }),
    })
    .run()
}

function summaryCourse(db: LearningHubDB, run: RecertRunView): number {
  if (run.courseId !== null) return run.courseId
  const first = db
    .select({ c: certificates.courseId })
    .from(certificates)
    .orderBy(asc(certificates.id))
    .limit(1)
    .all()[0]
  if (!first) throw new Error('no certificate to log a run against')
  return first.c
}

export function latestRun(db: LearningHubDB = getDb()): RecertRunView | null {
  const rows = db.select().from(recertificationRuns).all()
  const row = rows.sort((a, b) => b.id - a.id)[0]
  return row ? view(row) : null
}

/** Starts a run. Only one can be running at a time. */
export function startRecertification(
  courseId: number | null,
  actor: Actor,
  now: number = Date.now(),
  db: LearningHubDB = getDb(),
): Result<RecertRunView> {
  const running = db
    .select()
    .from(recertificationRuns)
    .where(eq(recertificationRuns.state, 'running'))
    .all()[0]
  if (running) return { ok: false, error: { code: 'already_running', runId: running.id } }
  const total = db
    .select({ id: certificates.id })
    .from(certificates)
    .where(scope(courseId))
    .all().length
  if (total === 0) return { ok: false, error: { code: 'nothing_to_do' } }
  const row = db
    .insert(recertificationRuns)
    .values({
      courseId,
      startedBy: actor.id,
      startedAt: now,
      countsJson: JSON.stringify(emptyCounts(total)),
    })
    .returning()
    .all()[0]!
  return { ok: true, value: view(row) }
}

/**
 * Handles the next batch of a running run. A certificate that fails is counted and the batch goes
 * on. The last batch closes the run and writes its one summary row. `doReissue` is a seam for
 * tests of the batch bound.
 */
export function runRecertificationBatch(
  runId: number,
  actor: Actor,
  now: number = Date.now(),
  db: LearningHubDB = getDb(),
  doReissue: Reissue = reissue,
): Result<RecertRunView> {
  const row = db
    .select()
    .from(recertificationRuns)
    .where(eq(recertificationRuns.id, runId))
    .all()[0]
  if (!row) return { ok: false, error: { code: 'unknown_run' } }
  if (row.state !== 'running') return { ok: false, error: { code: 'not_running' } }
  const batch = db
    .select()
    .from(certificates)
    .where(scope(row.courseId, row.cursorCertificateId))
    .orderBy(asc(certificates.id))
    .limit(RECERT_BATCH)
    .all()
  let counts = JSON.parse(row.countsJson) as RecertCounts
  let cursor = row.cursorCertificateId
  for (const cert of batch) {
    cursor = cert.id
    const pre = classify(cert, now, db)
    let outcome: RecertOutcome = pre
    if (pre.kind === 'reissued') {
      try {
        // The row's own learner, not the caller: a course holds one certificate per learner.
        const res = doReissue(cert.courseId, actor, now, db, cert.userId)
        outcome = res.ok
          ? { kind: 'reissued' }
          : res.error.code === 'nothing_changed'
            ? { kind: 'current' }
            : { kind: 'failed', code: FAILURE_CODE[res.error.code] }
      } catch {
        outcome = { kind: 'failed', code: 'error' }
      }
    }
    if (outcome.kind === 'failed') {
      db.insert(certificateAuditLog)
        .values({
          at: now,
          actorId: actor.id,
          actorRole: actor.role,
          action: 'certificate.recertification_failed',
          courseId: cert.courseId,
          ruleVersion: null,
          summaryJson: JSON.stringify({ runId, reason: outcome.code }),
        })
        .run()
    }
    counts = addOutcome(counts, outcome)
  }
  const finished = batch.length < RECERT_BATCH
  const next = db.$client
    .transaction(() => {
      db.update(recertificationRuns)
        .set({
          countsJson: JSON.stringify(counts),
          cursorCertificateId: cursor,
          ...(finished ? { state: 'done' as const, finishedAt: now } : {}),
        })
        .where(eq(recertificationRuns.id, runId))
        .run()
      const updated = view(
        db.select().from(recertificationRuns).where(eq(recertificationRuns.id, runId)).all()[0]!,
      )
      if (finished) summaryLog(db, updated, actor, 'recertification.run', now)
      return updated
    })
    .immediate()
  return { ok: true, value: next }
}

/** Stops a running run between batches. What it already did stays done. */
export function stopRecertification(
  runId: number,
  actor: Actor,
  now: number = Date.now(),
  db: LearningHubDB = getDb(),
): Result<RecertRunView> {
  const row = db
    .select()
    .from(recertificationRuns)
    .where(eq(recertificationRuns.id, runId))
    .all()[0]
  if (!row) return { ok: false, error: { code: 'unknown_run' } }
  if (row.state !== 'running') return { ok: false, error: { code: 'not_running' } }
  const next = db.$client
    .transaction(() => {
      db.update(recertificationRuns)
        .set({ state: 'stopped', finishedAt: now })
        .where(eq(recertificationRuns.id, runId))
        .run()
      const updated = view(
        db.select().from(recertificationRuns).where(eq(recertificationRuns.id, runId)).all()[0]!,
      )
      summaryLog(db, updated, actor, 'recertification.stopped', now)
      return updated
    })
    .immediate()
  return { ok: true, value: next }
}
