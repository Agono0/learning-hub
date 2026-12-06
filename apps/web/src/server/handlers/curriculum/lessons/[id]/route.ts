/**
 * /api/curriculum/lessons/:id — the lesson player.
 * GET  → theory, worked examples, key terms, resources, reflection prompts,
 *        the lesson's exercise cards, progress and prev/next lesson ids.
 * POST { action: 'start' | 'time' | 'reflect' | 'complete' | 'reopen', reflections? }
 *      'time' is kept so an older client's report is accepted, and it records nothing: no study
 *      time is stored (LMS-206 rule 1).
 *      'reflect' stores the reflection answers on their own, without touching the lesson's status:
 *      the answers used to travel only with 'complete', so a learner who typed one and pressed "Next
 *      lesson" lost it. It writes the same lesson_progress row 'complete' writes.
 *      'complete' awards lesson XP exactly once (first completion).
 */
import { z } from 'zod'
import { XP_REWARDS } from '@learning-hub/core/xp'
import { examShuffleKey } from '@learning-hub/db/repos/exam-shuffle'
import {
  completeLesson,
  getLessonView,
  reopenLesson,
  saveLessonReflections,
  startLesson,
} from '@learning-hub/db/repos/learning'
import { awardXp } from '@learning-hub/db/repos/xp'
import { db } from '@/lib/db'
import { readJson, withRoute } from '@/lib/api'
import { notFound, routeId, type IdContext } from '../../_shared'
import { requirePrincipal } from '@/lib/auth'
import { keyedRandom, publicExercise } from '@/server/exam-public'

export const GET = withRoute(async (req: Request, ctx: IdContext) => {
  const { actorId } = requirePrincipal(req, { capability: 'content.read' })
  const id = await routeId(ctx)
  const view = id ? getLessonView(id, actorId) : null
  if (!view) return notFound('lesson')
  // The stored exercise carries its key; the learner's browser gets the question only. Grading
  // reads the stored card in /api/curriculum/practice.
  const key = examShuffleKey()
  const exercises = await Promise.all(
    view.exercises.map(async (e) => ({
      ...e,
      exercise: publicExercise(
        e.exercise,
        await keyedRandom(key, `lesson:${actorId}:${e.cardId}`),
        'lesson',
      ),
    })),
  )
  return Response.json({ ...view, exercises })
})

const actionSchema = z.object({
  action: z.enum(['start', 'time', 'reflect', 'complete', 'reopen']),
  // No study time is accepted or stored: the field is not in the schema, so an older client that
  // still sends it is ignored rather than refused (LMS-206 rule 1).
  reflections: z.array(z.string().max(5000)).max(10).optional(),
})

export const POST = withRoute(async (req: Request, ctx: IdContext) => {
  const { actorId } = requirePrincipal(req, { capability: 'study.state' })
  const id = await routeId(ctx)
  const view = id ? getLessonView(id, actorId) : null
  if (!id || !view) return notFound('lesson')
  const body = await readJson(req, actionSchema)

  if (body.action === 'start' || body.action === 'time') {
    startLesson(id, actorId)
    return Response.json({ ok: true })
  }
  if (body.action === 'reflect') {
    saveLessonReflections(id, actorId, body.reflections ?? [])
    return Response.json({ ok: true, status: 'saved' })
  }
  if (body.action === 'reopen') {
    reopenLesson(id, actorId)
    return Response.json({ ok: true, status: 'in_progress' })
  }
  const firstTime = completeLesson(id, actorId, { reflections: body.reflections })
  if (firstTime) {
    // Rule 7: XP via the canonical awardXp path (repos/xp.ts). Keyed per lesson, so a lesson
    // reopened and completed again is still one award.
    awardXp(db, {
      source: 'lesson',
      meta: { lessonId: id, title: view.lesson.title },
      dedupeKey: `lesson:${id}`,
    })
  }
  return Response.json({
    ok: true,
    status: 'completed',
    xpEarned: firstTime ? XP_REWARDS.lesson : 0,
    nextLessonId: view.nextLessonId,
  })
})
