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
import {
  courses,
  effectivePassMark,
  examDates,
  examItemsForCourse,
  getCourseOverview,
  getExamAttempts,
  recordExamAttempt,
} from '@learning-hub/db'
import { eq } from 'drizzle-orm'
import { db } from '@/lib/db'
import { readJson, withRoute } from '@/lib/api'
import { seedFrom, shuffledIndices } from '@/ui/exercises/shuffle'
import { notFound, routeId, type IdContext } from '../../../_shared'
import { requirePrincipal } from '@/lib/auth'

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
function examOf(courseId: number) {
  const row = db.select({ spec: courses.spec }).from(courses).where(eq(courses.id, courseId)).get()
  const spec = (row?.spec as LhcfCourse | null)?.finalExam ?? null
  const frozen = examItemsForCourse(courseId)
  // Items tagged for the placement check are not graded here (LMS-081 rule 7).
  const bank = frozen ? { ...frozen, items: examEligible(frozen.items) } : null
  if (bank && bank.items.length > 0) {
    return {
      passScore: spec?.passScore ?? 0.8,
      minutes: spec?.minutes,
      exercises: bank.items.map((i) => i.exercise) as unknown as Exercise[],
      /** The stable key of each question, so a learner's wrong-answer report names the same item. */
      itemKeys: bank.items.map((i) => i.key),
      bank: { bankId: bank.bankId, bankVersion: bank.bankVersion },
    }
  }
  return spec ? { ...spec, bank: null, itemKeys: null } : null
}

/**
 * What a learner may see of a question before answering it.
 *
 * The graded answer, the model answer and the worked explanation are all removed here. Grading
 * reads the stored row again in POST, so nothing the client holds decides a score, and the
 * explanation travels back with the graded result instead of riding along with the question.
 */
const ANSWER_KEYS = ['answer', 'answers', 'solution', 'modelAnswer', 'why', 'explanation'] as const

export function publicExercise(exercise: Exercise, key?: string): Exercise {
  const copy = { ...(exercise as unknown as Record<string, unknown>) }
  for (const k of ANSWER_KEYS) delete copy[k]
  // Three formats carry their key in a field that is not called `answer` (#2769):
  //  - cloze: the blanks sit in the text as `{{answer}}`, so each one is sent empty;
  //  - ordering: `items` is stored in the correct order, so it is sent shuffled;
  //  - parsons: `lines` is the program in order and `distractors` names the wrong lines, so the
  //    two are merged and shuffled into one pool.
  if (exercise.type === 'cloze') {
    copy.text = exercise.text.replace(/\{\{[^{}]+\}\}/g, '{{_}}')
  } else if (exercise.type === 'ordering') {
    const perm = orderingPermutation(exercise.items.length, key)
    copy.items = perm.map((i) => exercise.items[i])
  } else if (exercise.type === 'parsons') {
    const pool = [...exercise.lines, ...(exercise.distractors ?? [])]
    copy.lines = shuffledIndices(pool.length, seedFrom(`parsons:${key ?? ''}`)).map((i) => pool[i])
    delete copy.distractors
  }
  return copy as unknown as Exercise
}

/**
 * The order an ordering exercise is sent in: `sent[j]` is stored item `perm[j]`. It is a pure
 * function of the question's place in the exam, so POST rebuilds the same permutation to turn the
 * learner's positions back into stored positions.
 */
export function orderingPermutation(count: number, key?: string): number[] {
  return shuffledIndices(count, seedFrom(`ordering:${key ?? ''}`))
}

/** The learner's answer to an ordering question, with sent positions turned back into stored ones. */
export function unshuffleAnswer(exercise: Exercise, answer: unknown, key?: string): unknown {
  if (exercise.type !== 'ordering') return answer
  const order = (answer as { order?: unknown } | null)?.order
  if (!Array.isArray(order)) return answer
  const perm = orderingPermutation(exercise.items.length, key)
  return {
    ...(answer as object),
    order: order.map((v) => (Number.isInteger(v) ? (perm[v as number] ?? -1) : -1)),
  }
}

export const GET = withRoute(async (req: Request, ctx: IdContext) => {
  const { actorId } = requirePrincipal(req)
  const id = await routeId(ctx)
  const exam = id ? examOf(id) : null
  if (!id || !exam) return notFound('exam')
  const overview = getCourseOverview(id, actorId)
  return Response.json({
    exercises: exam.exercises.map((exercise, i) => publicExercise(exercise, `${id}:${i}`)),
    passScore: effectivePassMark(id, exam.passScore) ?? exam.passScore,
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
  const { actorId } = requirePrincipal(req)
  const id = await routeId(ctx)
  const exam = id ? examOf(id) : null
  if (!id || !exam) return notFound('exam')
  const { answers } = await readJson(req, submitSchema)
  // The author's retake rules (LMS-224): a gap between attempts and an optional limit.
  const attempts = getExamAttempts(id!)
  if (attempts && !attempts.retake.allowed) {
    return Response.json(
      { error: attempts.retake.reason, message: attempts.retake.message },
      { status: 409 },
    )
  }
  const graded = exam.exercises.map((exercise, i) =>
    gradeExercise(exercise, unshuffleAnswer(exercise, answers[i], `${id}:${i}`)),
  )
  const passScore = effectivePassMark(id, exam.passScore) ?? exam.passScore
  const { score, passed } = recordExamAttempt(
    id,
    graded.map((g) => g.score),
    passScore,
    undefined,
    exam.bank,
  )
  const certificate = getCourseOverview(id, actorId)?.certificate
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
