/**
 * Exam attempts of one course (LMS-224 to LMS-226). GET lists the attempts with the best and latest
 * labels, the retake decision and the limit notice; with `attemptId` it returns that attempt's
 * question-by-question review, and with `deletePreview` the cost of a delete before it happens. POST
 * sets the retake rules (course staff only) or takes a delete back inside its window. DELETE removes
 * one attempt, or all of them, as a mark the learner can undo for ten seconds (LMS-228). Every read
 * and every write is scoped to the signed-in learner: another learner's attempt answers not_found,
 * never forbidden, so an attempt id cannot be used to learn that someone else sat the exam.
 *
 * One thing the scoping cannot hide: a row written before attempts carried a learner (migration 741)
 * has none, so it is shown in every learner's history rather than dropped, because dropping it would
 * erase the history of whoever sat it. Such a row can therefore still appear as another learner's
 * best, which is the limit of the no-backfill choice and ends when no rows without a learner are
 * left. The eligibility and certificate reads do not count them: `bestExamScore` leaves them out.
 */
import { z } from 'zod'
import {
  deleteExamAttempts,
  getExamAttempts,
  previewExamAttemptDeletion,
  reviewExamAttempt,
  setRetakeRules,
  undoDeleteExamAttempts,
} from '@learning-hub/db/repos/exam-attempts'
import { ApiError, readJson, withRoute } from '@/lib/api'
import { isCourseStaff } from '@/server/classroom'
import { courseActor } from '@/server/curriculum-identity'
import { requireCourseStanding } from '@/server/course-scope'

export const access = {
  public: false,
  scope: 'actor',
  capabilities: ['content.read', 'exam.sit'],
} as const

const bodySchema = z.discriminatedUnion('action', [
  z.object({
    action: z.literal('setRules'),
    courseId: z.number().int().positive(),
    cooldownMinutes: z.number().int().nullable(),
    maxAttempts: z.number().int().nullable(),
  }),
  z.object({
    action: z.literal('undoDelete'),
    courseId: z.number().int().positive(),
    ids: z.array(z.number().int().positive()).max(1000),
  }),
])

const deleteSchema = z.object({
  courseId: z.number().int().positive(),
  /** Null or absent deletes every attempt of the course. */
  attemptId: z.number().int().positive().nullable().optional(),
})

export const GET = withRoute(async (req: Request) => {
  const actor = await courseActor(req, 'content.read')
  const url = new URL(req.url)
  const courseId = Number(url.searchParams.get('courseId'))
  if (!Number.isInteger(courseId) || courseId <= 0) {
    return Response.json({ ok: false, error: 'pass courseId' }, { status: 400 })
  }
  requireCourseStanding(actor, courseId)
  // #7580: the staff question is about this course, so it is asked once the course is known.
  if (!isCourseStaff(actor, courseId)) {
    throw new ApiError(
      403,
      'Exam attempts do not record who sat them yet, so only course staff can read them',
      undefined,
      'staff_only',
    )
  }
  const attemptRaw = url.searchParams.get('attemptId')
  // What a delete would cost, before anything is removed (LMS-228).
  if (url.searchParams.get('deletePreview') !== null) {
    const found = previewExamAttemptDeletion(
      courseId,
      attemptRaw === null ? null : Number(attemptRaw),
      undefined,
      actor.actorId,
    )
    if (found.ok) return Response.json({ ok: true, preview: found.preview })
    return Response.json({ ok: false, error: found.error }, { status: 404 })
  }
  if (attemptRaw !== null) {
    const res = reviewExamAttempt(
      courseId,
      Number(attemptRaw),
      Date.now(),
      undefined,
      actor.actorId,
    )
    if (res.ok) return Response.json({ ok: true, lines: res.lines })
    return Response.json(
      { ok: false, error: res.error },
      { status: res.error === 'not_found' ? 404 : 410 },
    )
  }
  const view = getExamAttempts(courseId, Date.now(), undefined, actor.actorId)
  if (!view) return Response.json({ ok: false, error: 'unknown_course' }, { status: 404 })
  return Response.json({ ok: true, staff: isCourseStaff(actor, courseId), ...view })
})

export const POST = withRoute(async (req: Request) => {
  const actor = await courseActor(req, 'exam.sit')
  const body = await readJson(req, bodySchema)
  requireCourseStanding(actor, body.courseId)
  if (body.action === 'undoDelete') {
    const undone = undoDeleteExamAttempts(body.courseId, body.ids, actor.actorId, Date.now())
    if (undone.ok) return Response.json({ ok: true, restored: undone.restored })
    return Response.json({ ok: false, error: undone.error }, { status: 409 })
  }
  if (!isCourseStaff(actor, body.courseId)) {
    throw new ApiError(403, 'Only course staff may set the retake rules', undefined, 'staff_only')
  }
  const res = setRetakeRules(
    body.courseId,
    { cooldownMinutes: body.cooldownMinutes, maxAttempts: body.maxAttempts },
    actor.actorId,
  )
  if (res.ok) return Response.json({ ok: true })
  return Response.json(
    { ok: false, error: res.error.code, detail: res.error },
    { status: res.error.code === 'unknown_course' ? 404 : 400 },
  )
})

/** Delete one attempt, or every attempt of the course when no `attemptId` is sent (LMS-228). */
export const DELETE = withRoute(async (req: Request) => {
  const actor = await courseActor(req, 'exam.sit')
  const body = await readJson(req, deleteSchema)
  requireCourseStanding(actor, body.courseId)
  const res = deleteExamAttempts(body.courseId, body.attemptId ?? null, actor.actorId, Date.now())
  if (!res.ok) return Response.json({ ok: false, error: res.error }, { status: 404 })
  return Response.json({
    ok: true,
    ids: res.ids,
    bestBefore: res.bestBefore,
    bestAfter: res.bestAfter,
    undoUntil: res.undoUntil,
  })
})
