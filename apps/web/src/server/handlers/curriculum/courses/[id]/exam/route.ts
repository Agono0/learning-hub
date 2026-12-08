/**
 * /api/curriculum/courses/:id/exam — the course's final exam.
 * GET  → { exercises, passScore, minutes, bestScore, attempts, examIds }
 *        `examIds` are the exam-date rows tied to this course. The page uses them to
 *        confirm that a `&exam=<id>` reminder link points at THIS course's exam
 *        (NTI-124), so it can highlight the exam instead of guessing.
 * POST { answers: unknown[] } (one per exercise, in order) → graded attempt:
 *      per-question score + feedback, overall score, passed, and what the
 *      certificate still needs. Grading happens HERE, never in the client.
 *
 * Exam answers are intentionally not scheduled as cards: a final exam
 * measures, while the lesson exercises (already cards) do the spacing.
 */
import { z } from 'zod'
import { gradeExercise } from '@learning-hub/core/practice'
import { examEligible } from '@learning-hub/core/courses'
import type { Exercise } from '@learning-hub/core/practice'
import type { LhcfCourse } from '@learning-hub/core/curriculum'
import { getExamAttempts } from '@learning-hub/db/repos/exam-attempts'
import { examShuffleKey } from '@learning-hub/db/repos/exam-shuffle'
import { getCourseOverview, recordExamAttempt } from '@learning-hub/db/repos/learning'
import { effectivePassMark } from '@learning-hub/db/repos/pass-marks'
import { examItemsForCourse } from '@learning-hub/db/repos/question-banks'
import { courses, examDates } from '@learning-hub/db/schema/04-curriculum'
import { and, eq } from 'drizzle-orm'
import { db } from '@/lib/db'
import { readJson, withRoute } from '@/lib/api'
import { notFound, routeId, type IdContext } from '../../../_shared'
import { requirePrincipal } from '@/lib/auth'
import { keyedRandom, publicExercise, restoreAnswer } from '@/server/exam-public'
import { writeScope } from '@/server/write-scope'
import { inCallerWorkspace } from '@/server/deck-scope'
import type { ContentScope } from '@learning-hub/db/repos/content-scope'

export const access = {
  public: false,
  scope: 'actor',
  capabilities: ['exam.read', 'exam.sit'],
} as const

/** Exam-date row ids tied to a course, ascending. Empty when none were scheduled. */
function examIdsOf(courseId: number): number[] {
  return db
    .select({ id: examDates.id })
    .from(examDates)
    .where(eq(examDates.courseId, courseId))
    .all()
    .map((r) => r.id)
    .sort((a, b) => a - b)
}

/**
 * The exam a learner sits. A course that pins a question bank (LMS-210 rule 4) draws its questions
 * from the frozen version it pinned, so a later bank edit never reaches it; the pass mark and the
 * time limit stay the course's own. A course with no bank reads the questions in its document.
 */
function examOf(scope: ContentScope, courseId: number) {
  // The course id comes from the path, so it is read in the caller's scope like every other read in
  // this function (#7745): another workspace's course has no exam to sit here.
  const row = db
    .select({ spec: courses.spec })
    .from(courses)
    .where(
      and(eq(courses.id, courseId), inCallerWorkspace(courses.workspaceId, scope.workspaceId)),
    )
    .get()
  const spec = (row?.spec as LhcfCourse | null)?.finalExam ?? null
  const frozen = examItemsForCourse(scope, courseId)
  // Items tagged for the placement check are not graded here (LMS-081 rule 7).
  const bank = frozen ? { ...frozen, items: examEligible(frozen.items) } : null
  if (bank && bank.items.length > 0) {
    return {
      // No default: a course that states no pass mark leaves this null, so the attempt is a score only.
      passScore: spec?.passScore ?? null,
      minutes: spec?.minutes,
      exercises: bank.items.map((i) => i.exercise) as unknown as Exercise[],
      /** The stable key of each question, so a learner's wrong-answer report names the same item. */
      itemKeys: bank.items.map((i) => i.key),
      bank: { bankId: bank.bankId, bankVersion: bank.bankVersion },
    }
  }
  return spec ? { ...spec, bank: null, itemKeys: null } : null
}

export { publicExercise }

export const GET = withRoute(async (req: Request, ctx: IdContext) => {
  const principal = requirePrincipal(req, { capability: 'exam.read' })
  const { actorId } = principal
  const id = await routeId(ctx)
  const exam = id ? examOf(writeScope(principal), id) : null
  if (!id || !exam) return notFound('exam')
  const overview = getCourseOverview(writeScope(principal), id, actorId)
  const shuffleKey = examShuffleKey()
  return Response.json({
    exercises: await Promise.all(
      exam.exercises.map(async (e, i) =>
        publicExercise(e, await keyedRandom(shuffleKey, `exam:${actorId}:${id}:${i}`)),
      ),
    ),
    passScore: effectivePassMark(id, exam.passScore ?? null),
    minutes: exam.minutes ?? null,
    bestScore: overview?.exam?.bestScore ?? null,
    attempts: overview?.exam?.attempts ?? 0,
    examIds: examIdsOf(id),
    /** The bank version the questions came from, so the page can say which one (LMS-210). */
    bank: exam.bank,
    /** Per question, in order; null when the questions are not bank items (nothing to report on). */
    itemKeys: exam.itemKeys,
  })
})

const submitSchema = z.object({ answers: z.array(z.unknown()).max(200) })

export const POST = withRoute(async (req: Request, ctx: IdContext) => {
  const principal = requirePrincipal(req, { capability: 'exam.sit' })
  const { actorId } = principal
  const id = await routeId(ctx)
  const exam = id ? examOf(writeScope(principal), id) : null
  if (!id || !exam) return notFound('exam')
  const { answers } = await readJson(req, submitSchema)
  // The author's retake rules (LMS-224): a gap between attempts and an optional limit.
  const attempts = getExamAttempts(id!, Date.now(), undefined, actorId)
  if (attempts && !attempts.retake.allowed) {
    return Response.json(
      { error: attempts.retake.reason, message: attempts.retake.message },
      { status: 409 },
    )
  }
  const graded = exam.exercises.map((exercise, i) =>
    gradeExercise(exercise, restoreAnswer(exercise, answers[i])),
  )
  const passScore = effectivePassMark(id, exam.passScore ?? null)
  const attempt = recordExamAttempt(
    writeScope(principal),
    id,
    graded.map((g) => g.score),
    passScore,
    {
      bank: exam.bank,
      // The attempt belongs to the learner who sat it: without this, the next learner on the same
      // database would see this score as their best and have this attempt count against their limit.
      learner: actorId,
      questionCount: exam.exercises.length,
      // Kept so the review can show what the learner wrote (LMS-226 rule 3).
      answers: exam.exercises.map((exercise, i) => restoreAnswer(exercise, answers[i])),
    },
  )
  // The write path validates the attempt itself (LMS-223), so a refusal is a real answer here and
  // nothing was stored.
  if (!attempt.ok) {
    return Response.json({ error: attempt.error.code, detail: attempt.error }, { status: 422 })
  }
  const { score, passed } = attempt
  const certificate = getCourseOverview(writeScope(principal), id, actorId)?.certificate
  return Response.json({
    score,
    passed,
    passScore,
    results: graded.map((g, i) => ({
      score: g.score,
      correct: g.correct,
      feedback: g.feedback,
      pending: g.pending ?? false,
      /** The worked solution, released only after the attempt is graded. */
      explanation: exam.exercises[i]?.explanation ?? null,
    })),
    certificate: certificate
      ? { eligible: certificate.eligible, missing: certificate.missing }
      : null,
  })
})
