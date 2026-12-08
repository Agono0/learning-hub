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
import {
  courseIdForCard,
  lessonIdForCard,
  recordLessonAttempt,
} from '@learning-hub/db/repos/learning'
import { executeReview } from '@learning-hub/db/review-service'
import { cards } from '@learning-hub/db/schema/01-content'
import { db } from '@/lib/db'
import { readJson, withRoute } from '@/lib/api'
import { restoreAnswer } from '@/server/exam-public'
import { requireSessionOnly } from '@/server/handlers/api-keys/_session'
import { courseRoleForWrite } from '@/server/classroom'
import { notFound } from '../_shared'
import { requireCardInWorkspace } from '@/server/deck-scope'
import { writeScope } from '@/server/write-scope'
import { seatActor } from '@/server/seat-scope'

export const access = { public: false, scope: 'workspace-member' } as const

const practiceSchema = z.object({
  cardId: z.number().int().positive(),
  answer: z.unknown(),
  confidence: z.union([z.literal(0), z.literal(1)]).optional(),
  timeMs: z.number().int().min(0).max(3_600_000).optional(),
  pretest: z.boolean().optional(),
})

export const POST = withRoute(async (req: Request) => {
  // A learner's own review is a session's, not a key's: `requireSessionOnly` refuses a key before the
  // body is read. The capability that used to sit here, `study.state`, is held by no member role, so
  // it was never a door for a learner; with it gone the card's course is the whole authorization.
  // The role comes from the course - a roster row, an active enrolment, or the install owner - and
  // never from a capability, so a staff-capability holder who is not on the card's course is refused
  // here like anyone else.
  const principal = requireSessionOnly(req, { allowMember: true })
  const body = await readJson(req, practiceSchema)
  // The exercise is graded on a card the caller names: a card in another workspace is refused here
  // rather than read, so the answer to it cannot leak another workspace's prompt (#2421).
  requireCardInWorkspace(body.cardId, principal.workspaceId)
  const card = db.select().from(cards).where(eq(cards.id, body.cardId)).get()
  const exercise = card?.content.exercise
  if (!card || !exercise) return notFound('exercise card')

  // Answering a course's card is course work: the card's course decides whether the caller is on
  // it. A card that belongs to no course is a plain deck card, the caller's own review, and is left
  // to the deck's own scope.
  const courseId = courseIdForCard(writeScope(principal), card.id)
  if (courseId !== null) courseRoleForWrite({ principal, actorId: principal.actorId }, courseId)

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
    // The seat that answered, so the review row is attributable (#6794). This route already admits
    // a member session, and this is the grade a member actually writes today.
    actorId: seatActor(principal),
  })
  const lessonId = lessonIdForCard(writeScope(principal), card.id)
  if (lessonId !== null)
    recordLessonAttempt(writeScope(principal), lessonId, result.correct, principal.actorId)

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
