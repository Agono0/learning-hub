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
import { courseActor } from '@/server/curriculum-identity'
import { courseRoleForWrite, courseRoleOf } from '@/server/classroom'
import { requireSessionOnly } from '@/server/handlers/api-keys/_session'
import { keyedRandom, publicExercise } from '@/server/exam-public'
import { writeScope } from '@/server/write-scope'

export const access = { public: false, scope: 'actor', capability: 'content.read' } as const

export const GET = withRoute(async (req: Request, ctx: IdContext) => {
  // `courseActor` is the member door (#5163): without `allowMember` a member session is refused as
  // an owner-only route before `content.read` is ever read.
  const actor = await courseActor(req, 'content.read')
  const id = await routeId(ctx)
  const view = getLessonView(writeScope(actor.principal), id, actor.actorId)
  if (!view) return notFound('lesson')
  // A lesson is its course's content, and `content.read` is not course-scoped: the course decides
  // whether the caller is on it, as one of its teachers or an enrolled learner.
  courseRoleOf(actor, view.course.id)
  // The stored exercise carries its key; the learner's browser gets the question only. Grading
  // reads the stored card in /api/curriculum/practice.
  const key = examShuffleKey()
  const exercises = await Promise.all(
    view.exercises.map(async (e) => ({
      ...e,
      exercise: publicExercise(
        e.exercise,
        await keyedRandom(key, `lesson:${actor.actorId}:${e.cardId}`),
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
  // A learner's own study record is a session's, not a key's: `requireSessionOnly` refuses a key
  // outright, before the body is read. The capability that used to sit here, `study.state`, is held
  // by no member role, so it was never a door for a learner. With it gone the course's own role is
  // the whole authorisation, which is why the check below has to be right rather than merely present.
  // That role comes from the course - a roster row, an active enrolment, or the install owner - and
  // never from a capability, so a staff-capability holder who is not on this course is refused here
  // like anyone else.
  const principal = requireSessionOnly(req, { allowMember: true })
  const id = await routeId(ctx)
  // `writeScope` takes a Principal and reads `workspaceId` off it; a CourseActor has no such field,
  // so passing one fell through to the caller's first seat (#8218).
  const view = id ? getLessonView(writeScope(principal), id, principal.actorId) : null
  if (!id || !view) return notFound('lesson')
  courseRoleForWrite({ principal, actorId: principal.actorId }, view.course.id)
  const body = await readJson(req, actionSchema)

  if (body.action === 'start' || body.action === 'time') {
    startLesson(writeScope(principal), id, principal.actorId)
    return Response.json({ ok: true })
  }
  if (body.action === 'reflect') {
    saveLessonReflections(writeScope(principal), id, principal.actorId, body.reflections ?? [])
    return Response.json({ ok: true, status: 'saved' })
  }
  if (body.action === 'reopen') {
    reopenLesson(writeScope(principal), id, principal.actorId)
    return Response.json({ ok: true, status: 'in_progress' })
  }
  const firstTime = completeLesson(writeScope(principal), id, principal.actorId, {
    reflections: body.reflections,
  })
  if (firstTime) {
    // Rule 7: XP via the canonical awardXp path (repos/xp.ts). Keyed per lesson and per seat, so a
    // lesson reopened and completed again is still one award for that learner, and the second
    // learner's completion is an award of its own rather than a collision with the first.
    awardXp(db, {
      source: 'lesson',
      meta: { lessonId: id, title: view.lesson.title },
    // Rows written before this key carried a seat are keyed `lesson:<id>`, and that key does not
    // name a learner, so they cannot be attributed by reading them. They will not collide with the
    // key below, which means a learner who finished this lesson before this change can be awarded
    // once more. That one-time double award is accepted rather than backfilled: a backfill would have
    // to invent an owner, and a wrong owner here pays the wrong person.
      dedupeKey: `lesson:${id}:${principal.actorId}`,
    })
  }
  return Response.json({
    ok: true,
    status: 'completed',
    xpEarned: firstTime ? XP_REWARDS.lesson : 0,
    nextLessonId: view.nextLessonId,
  })
})
