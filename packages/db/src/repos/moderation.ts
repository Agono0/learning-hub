/**
 * Second marking, adjudication and release persistence (spec LMS-153, LMS-154). The rules live in
 * `@learning-hub/core/grading`; this file reads and writes `mark_reviews`, `mark_adjudications` and
 * `assessment_releases`. A held learner keeps their value hidden while the rest release.
 */
import { eq } from 'drizzle-orm'
import {
  checkMarker,
  finalMark,
  heldLearnerView,
  holdFor,
  isDue,
  learnerDate,
  needsAdjudication,
  outstandingLine,
  refusalLine,
  releaseBlockers,
  releaseStatus,
  viewForSecondMarker,
  type Adjudication,
  type FinalMark,
  type Hold,
  type MarkEntry,
  type MarkerKind,
  type ReleaseRecord,
  type SecondMarkerView,
} from '@learning-hub/core/grading'
import { getDb, type LearningHubDB } from '../index'
import {
  assessmentReleases,
  assignments,
  markAdjudications,
  markReviews,
  submissions,
} from '../schema'
import { getRubric, scaleView } from './marks'

export interface ModerationFailure {
  code:
    | 'self_marking'
    | 'not_found'
    | 'no_scale'
    | 'second_missing'
    | 'disagreement'
    | 'first_missing'
    | 'blocked'
  detail?: string
  blockers?: string[]
}

export interface ModerationView {
  submissionId: number
  first: MarkEntry | null
  second: MarkEntry | null
  adjudication: Adjudication | null
  final: FinalMark
  outstanding: string | null
  disagreement: { required: boolean; sentence: string } | null
}

const entry = (row: typeof markReviews.$inferSelect): MarkEntry => ({
  submissionId: row.submissionId,
  markerId: row.markerId,
  kind: row.kind as MarkerKind,
  value: row.value,
  comments: row.comments,
  at: row.at,
})

function submissionRow(submissionId: number, db: LearningHubDB) {
  return db.select().from(submissions).where(eq(submissions.id, submissionId)).all()[0] ?? null
}

function assignmentOf(submissionId: number, db: LearningHubDB) {
  const submission = submissionRow(submissionId, db)
  if (!submission) return null
  const assignment = db
    .select()
    .from(assignments)
    .where(eq(assignments.id, submission.assignmentId))
    .all()[0]
  return assignment ? { submission, assignment } : null
}

export function recordMark(
  submissionId: number,
  input: {
    markerId: string
    kind: MarkerKind
    value: number
    comments?: string
    coTeacherIds?: string[]
  },
  now: number = Date.now(),
  db: LearningHubDB = getDb(),
): { ok: true; view: ModerationView } | ({ ok: false } & ModerationFailure) {
  const where = assignmentOf(submissionId, db)
  if (!where) return { ok: false, code: 'not_found' }
  const guard = checkMarker({
    markerId: input.markerId,
    learnerId: where.submission.userId,
    coTeacherIds: input.coTeacherIds,
  })
  if (!guard.ok) return { ok: false, code: 'self_marking' }
  const existing = db
    .select()
    .from(markReviews)
    .where(eq(markReviews.submissionId, submissionId))
    .all()
    .find((row) => row.kind === input.kind)
  if (existing) {
    db.update(markReviews)
      .set({
        markerId: input.markerId,
        value: input.value,
        comments: input.comments ?? '',
        at: now,
      })
      .where(eq(markReviews.id, existing.id))
      .run()
  } else {
    db.insert(markReviews)
      .values({
        submissionId,
        markerId: input.markerId,
        kind: input.kind,
        value: input.value,
        comments: input.comments ?? '',
        at: now,
      })
      .run()
  }
  return { ok: true, view: moderationView(submissionId, db)! }
}

export function adjudicate(
  submissionId: number,
  input: { adjudicatorId: string; value: number; reason: string },
  now: number = Date.now(),
  db: LearningHubDB = getDb(),
): { ok: true; view: ModerationView } | ({ ok: false } & ModerationFailure) {
  const where = assignmentOf(submissionId, db)
  if (!where) return { ok: false, code: 'not_found' }
  const existing = db
    .select()
    .from(markAdjudications)
    .where(eq(markAdjudications.submissionId, submissionId))
    .all()[0]
  if (existing) {
    db.update(markAdjudications)
      .set({
        adjudicatorId: input.adjudicatorId,
        value: input.value,
        reason: input.reason,
        at: now,
      })
      .where(eq(markAdjudications.id, existing.id))
      .run()
  } else {
    db.insert(markAdjudications)
      .values({
        submissionId,
        adjudicatorId: input.adjudicatorId,
        value: input.value,
        reason: input.reason,
        at: now,
      })
      .run()
  }
  return { ok: true, view: moderationView(submissionId, db)! }
}

export function moderationView(
  submissionId: number,
  db: LearningHubDB = getDb(),
): ModerationView | null {
  const where = assignmentOf(submissionId, db)
  if (!where) return null
  const rows = db.select().from(markReviews).where(eq(markReviews.submissionId, submissionId)).all()
  const first = rows.find((row) => row.kind === 'first')
  const second = rows.find((row) => row.kind === 'second')
  const adjudicationRow = db
    .select()
    .from(markAdjudications)
    .where(eq(markAdjudications.submissionId, submissionId))
    .all()[0]
  const scale = scaleView(where.assignment.courseId, db).scale
  if (!scale) return null
  const maximum = where.assignment.pointsMax ?? 0
  const final = finalMark({
    first: first ? entry(first) : null,
    second: second ? entry(second) : null,
    adjudication: adjudicationRow
      ? {
          submissionId,
          adjudicatorId: adjudicationRow.adjudicatorId,
          value: adjudicationRow.value,
          reason: adjudicationRow.reason,
          at: adjudicationRow.at,
        }
      : null,
    maximum,
    scale,
  })
  const disagreement =
    first && second ? needsAdjudication(first.value, second.value, maximum, scale) : null
  return {
    submissionId,
    first: first ? entry(first) : null,
    second: second ? entry(second) : null,
    adjudication: adjudicationRow
      ? {
          submissionId,
          adjudicatorId: adjudicationRow.adjudicatorId,
          value: adjudicationRow.value,
          reason: adjudicationRow.reason,
          at: adjudicationRow.at,
        }
      : null,
    final,
    outstanding: outstandingLine(final),
    disagreement: disagreement
      ? { required: disagreement.required, sentence: disagreement.sentence }
      : null,
  }
}

/** The second marker's view: blind until they have entered their own value. */
export function secondMarkerView(
  submissionId: number,
  db: LearningHubDB = getDb(),
): SecondMarkerView {
  const view = moderationView(submissionId, db)
  return viewForSecondMarker(view?.first ?? null, view?.second ?? null)
}

function releaseRecord(assignmentId: number, db: LearningHubDB): ReleaseRecord {
  const row = db
    .select()
    .from(assessmentReleases)
    .where(eq(assessmentReleases.assignmentId, assignmentId))
    .all()[0]
  return {
    assignmentId,
    mode: (row?.mode as ReleaseRecord['mode']) ?? 'manual',
    scheduledAt: row?.scheduledAt ?? null,
    releasedAt: row?.releasedAt ?? null,
    zone: row?.zone ?? 'UTC',
    holds: (row?.held ?? []) as Hold[],
  }
}

function saveRecord(record: ReleaseRecord, now: number, db: LearningHubDB) {
  const existing = db
    .select()
    .from(assessmentReleases)
    .where(eq(assessmentReleases.assignmentId, record.assignmentId))
    .all()[0]
  const values = {
    assignmentId: record.assignmentId,
    mode: record.mode,
    scheduledAt: record.scheduledAt,
    releasedAt: record.releasedAt,
    zone: record.zone,
    held: record.holds,
  }
  if (existing) {
    db.update(assessmentReleases).set(values).where(eq(assessmentReleases.id, existing.id)).run()
  } else {
    db.insert(assessmentReleases)
      .values({ ...values, createdAt: now })
      .run()
  }
}

export interface ReleaseView {
  assignmentId: number
  mode: string
  scheduledAt: number | null
  releasedAt: number | null
  zone: string
  status: string
  learnerDate: string | null
  due: boolean
  holds: Hold[]
  refusal: string | null
  outstanding: { submissionId: number; line: string }[]
}

export function setRelease(
  assignmentId: number,
  input: { mode: 'manual' | 'scheduled'; scheduledAt?: number | null; zone?: string },
  now: number = Date.now(),
  db: LearningHubDB = getDb(),
): { ok: true; view: ReleaseView } | ({ ok: false } & ModerationFailure) {
  const assignment = db.select().from(assignments).where(eq(assignments.id, assignmentId)).all()[0]
  if (!assignment) return { ok: false, code: 'not_found' }
  const record = releaseRecord(assignmentId, db)
  saveRecord(
    {
      ...record,
      mode: input.mode,
      scheduledAt: input.mode === 'scheduled' ? (input.scheduledAt ?? now) : null,
      zone: input.zone ?? assignment.zone ?? record.zone,
    },
    now,
    db,
  )
  return { ok: true, view: releaseView(assignmentId, now, db) }
}

/** Release now. A second mark, an adjudication or an unmarked criterion stops it, named. */
export function releaseNow(
  assignmentId: number,
  now: number = Date.now(),
  db: LearningHubDB = getDb(),
): { ok: true; view: ReleaseView } | ({ ok: false } & ModerationFailure) {
  const assignment = db.select().from(assignments).where(eq(assignments.id, assignmentId)).all()[0]
  if (!assignment) return { ok: false, code: 'not_found' }
  const view = releaseView(assignmentId, now, db)
  const outstanding = view.outstanding.filter((row) => row.line !== '')
  if (outstanding.length > 0) {
    return {
      ok: false,
      code: 'blocked',
      blockers: outstanding.map((row) => row.line),
      detail: refusalLine(['second_mark']) ?? undefined,
    }
  }
  const record = releaseRecord(assignmentId, db)
  saveRecord({ ...record, releasedAt: now }, now, db)
  return { ok: true, view: releaseView(assignmentId, now, db) }
}

export function holdLearner(
  assignmentId: number,
  input: { learnerId: string; reason: string },
  now: number = Date.now(),
  db: LearningHubDB = getDb(),
): { ok: true; view: ReleaseView } | ({ ok: false } & ModerationFailure) {
  const assignment = db.select().from(assignments).where(eq(assignments.id, assignmentId)).all()[0]
  if (!assignment) return { ok: false, code: 'not_found' }
  const record = releaseRecord(assignmentId, db)
  const holds = record.holds.filter((hold) => hold.learnerId !== input.learnerId)
  holds.push({ learnerId: input.learnerId, reason: input.reason, at: now })
  saveRecord({ ...record, holds }, now, db)
  return { ok: true, view: releaseView(assignmentId, now, db) }
}

export function clearHold(
  assignmentId: number,
  learnerId: string,
  now: number = Date.now(),
  db: LearningHubDB = getDb(),
): { ok: true; view: ReleaseView } {
  const record = releaseRecord(assignmentId, db)
  saveRecord(
    { ...record, holds: record.holds.filter((hold) => hold.learnerId !== learnerId) },
    now,
    db,
  )
  return { ok: true, view: releaseView(assignmentId, now, db) }
}

/** What a learner reads of the release, with the value hidden while they are held. */
export function learnerReleaseView(
  assignmentId: number,
  learnerId: string,
  now: number = Date.now(),
  db: LearningHubDB = getDb(),
): { released: boolean; value: null; reason: string | null; date: string | null } {
  const view = releaseView(assignmentId, now, db)
  const hold = holdFor(view.holds, learnerId)
  if (hold || !view.releasedAt) {
    const held = heldLearnerView(hold)
    return { released: false, value: null, reason: held.reason, date: null }
  }
  return { released: true, value: null, reason: null, date: view.learnerDate }
}

export function releaseView(
  assignmentId: number,
  now: number = Date.now(),
  db: LearningHubDB = getDb(),
): ReleaseView {
  const record = releaseRecord(assignmentId, db)
  const rows = db.select().from(submissions).where(eq(submissions.assignmentId, assignmentId)).all()
  const outstanding: ReleaseView['outstanding'] = []
  for (const submission of rows) {
    const view = moderationView(submission.id, db)
    const rubric = getRubric(assignmentId, db)
    const blockers = releaseBlockers({
      final: view?.final ?? { value: null, blocked: 'first_missing' },
      unmarked: rubric && !view?.final.value ? rubric.criteria.map((c) => c.id) : [],
    })
    if (blockers.length > 0) {
      outstanding.push({ submissionId: submission.id, line: refusalLine(blockers) ?? '' })
    }
  }
  const status = releaseStatus(record, now)
  return {
    assignmentId,
    mode: record.mode,
    scheduledAt: record.scheduledAt,
    releasedAt: record.releasedAt,
    zone: record.zone,
    status: isDue(record, now) && record.releasedAt === null ? 'due' : status,
    learnerDate: learnerDate(record.scheduledAt ?? record.releasedAt, record.zone),
    due: isDue(record, now),
    holds: record.holds,
    refusal: outstanding.length > 0 ? (outstanding[0]?.line ?? null) : null,
    outstanding,
  }
}
