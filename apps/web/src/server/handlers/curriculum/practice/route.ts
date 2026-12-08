/**
 * POST /api/curriculum/practice — answer one exercise card.
 *
 * Body: { cardId, answer, confidence?, timeMs? }
 * 1. grades the answer on the server (gradeExercise — never trusted from UI);
 * 2. unless the grade is pending (free text / code awaiting a score), records
 *    it through the ONE review pipeline (executeReview: FSRS, revlog, XP,
 *    streak, BKT/Elo mastery) — so lesson practice and deck review are the
 *    same memory system;
 * 3. counts the attempt on the card's lesson.
 */
import { eq } from 'drizzle-orm'
import { z } from 'zod'
import { gradeExercise } from '@learning-hub/core/practice'
import { lessonIdForCard, recordLessonAttempt } from '@learning-hub/db/repos/learning'
import { executeReview } from '@learning-hub/db/review-service'
import { cards } from '@learning-hub/db/schema/01-content'
import { db } from '@/lib/db'
import { readJson, withRoute } from '@/lib/api'
import { restoreAnswer } from '@/server/exam-public'
import { notFound } from '../_shared'
import { requirePrincipal } from '@/lib/auth'
import { requireCardInWorkspace } from '@/server/deck-scope'

const practiceSchema = z.object({
  cardId: z.number().int().positive(),
  answer: z.unknown(),
  confidence: z.union([z.literal(0), z.literal(1)]).optional(),
  timeMs: z.number().int().min(0).max(3_600_000).optional(),
  pretest: z.boolean().optional(),
})

export const POST = withRoute(async (req: Request) => {
  const principal = requirePrincipal(req, { capability: 'study.state' })
  const { actorId } = principal
  const body = await readJson(req, practiceSchema)
  // The exercise is graded on a card the caller names: a card in another workspace is refused here
  // rather than read, so the answer to it cannot leak another workspace's prompt (#2421).
  requireCardInWorkspace(body.cardId, principal.workspaceId)
  const card = db.select().from(cards).where(eq(cards.id, body.cardId)).get()
  const exercise = card?.content.exercise
  if (!card || !exercise) return notFound('exercise card')

  const result = gradeExercise(exercise, restoreAnswer(exercise, body.answer))

  // Lesson Pretesting effect (Richland, Kornell & Kao 2009):
  // Pretesting primes cognitive curiosity without altering BKT mastery or Elo (Rule 7)
  if (body.pretest) {
    return Response.json({
      result,
      pretest: true,
      explanation: exercise.explanation ?? null,
      review: null,
    })
  }

  if (result.pending) return Response.json({ result, review: null })

  const review = await executeReview({
    cardId: card.id,
    grade: result.grade,
    confidence: body.confidence ?? 1,
    timeMs: body.timeMs,
  })
  const lessonId = lessonIdForCard(card.id)
  if (lessonId !== null) recordLessonAttempt(lessonId, result.correct, actorId)

  return Response.json({
    result,
    explanation: exercise.explanation ?? null,
    review: {
      due: review.card.due,
      xpEarned: review.xpEarned,
      streak: review.streak.current ?? null,
    },
  })
})
