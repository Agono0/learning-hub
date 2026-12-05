/**
 * The learner's own result (spec LMS-155). It reads the released mark, the feedback picks and the
 * correction history for one submission, and returns nothing at all for another learner. A held
 * mark keeps its value hidden.
 */
import { eq } from 'drizzle-orm'
import {
  buildResult,
  completionCheck,
  holdFor,
  learnerDate,
  type CompletionCheck,
  type LearnerResult,
  type ResultCriterion,
} from '@learning-hub/core/grading'
import { getDb, type LearningHubDB } from '../client'
import { assignments, submissions } from '../schema'
import { changesOf, releasedFeedbackOf } from './grading'
import { markView, scaleView } from './marks'
import { releaseView } from './moderation'

export interface ResultFailure {
  code: 'not_found'
}

export function learnerResult(
  submissionId: number,
  learnerId: string,
  now: number = Date.now(),
  db: LearningHubDB = getDb(),
  locale = 'en',
): LearnerResult | null {
  const submission = db.select().from(submissions).where(eq(submissions.id, submissionId)).all()[0]
  if (!submission) return null
  // A learner reads only their own mark. Anyone else's is not found, not forbidden.
  if (submission.userId !== learnerId) return null
  const assignment = db
    .select()
    .from(assignments)
    .where(eq(assignments.id, submission.assignmentId))
    .all()[0]
  if (!assignment) return null
  const release = releaseView(assignment.id, now, db)
  const hold = holdFor(release.holds, learnerId)
  const mark = markView(submissionId, db)
  const feedback = releasedFeedbackOf(submissionId, db)
  const criteria: ResultCriterion[] = (feedback?.picks ?? []).map((pick) => ({
    criterionId: pick.criterionId,
    level: pick.level,
    points: pick.points,
    note: feedback?.notes.find((entry) => entry.criterionId === pick.criterionId)?.note ?? null,
  }))
  const threshold = scaleView(assignment.courseId, db).threshold
  return buildResult({
    submissionId,
    // A released mark is what a learner reads; an assessment release record only adds a hold.
    released: mark?.mark !== null && mark?.mark !== undefined,
    mark: mark?.mark?.released ?? null,
    maximum: assignment.pointsMax ?? 0,
    band: mark?.conversion?.band?.label ?? null,
    criteria,
    overallNote: feedback?.overallNote ?? null,
    releaseDate: learnerDate(mark?.releasedAt ?? release.releasedAt, release.zone, locale),
    history: changesOf(submissionId, db).map((change) => ({
      previousTotal: change.previousTotal,
      newTotal: change.newTotal,
      at: change.createdAt,
      reason: change.reason,
    })),
    heldReason: hold?.reason ?? null,
    passThreshold: threshold,
  })
}

/** What a released mark does for completion: it feeds the audit and writes no certificate. */
export function completionOf(
  submissionId: number,
  db: LearningHubDB = getDb(),
): CompletionCheck | null {
  const submission = db.select().from(submissions).where(eq(submissions.id, submissionId)).all()[0]
  if (!submission) return null
  const assignment = db
    .select()
    .from(assignments)
    .where(eq(assignments.id, submission.assignmentId))
    .all()[0]
  if (!assignment) return null
  const mark = markView(submissionId, db)
  return completionCheck({
    total: mark?.mark?.released ?? null,
    maximum: assignment.pointsMax ?? 0,
    threshold: scaleView(assignment.courseId, db).threshold,
    scale: scaleView(assignment.courseId, db).scale,
  })
}
