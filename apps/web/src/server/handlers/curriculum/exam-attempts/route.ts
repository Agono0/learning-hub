/**
 * Exam attempts of one course (LMS-224 to LMS-226). GET lists the attempts with the best and latest
 * labels, the retake decision and the limit notice; with `attemptId` it returns that attempt's
 * question-by-question review. POST sets the retake rules and is course staff only.
 *
 * An attempt row does not name the learner who sat it, so these reads cannot be scoped to the
 * caller. Until it does, both reads are for course staff only. Do not loosen the identity gate
 * (`courseActor` admits only the owner today) without giving the attempt its learner first.
 */
import { z } from 'zod'
import { getExamAttempts, reviewExamAttempt, setRetakeRules } from '@learning-hub/db'
import { ApiError, readJson, withRoute } from '@/lib/api'
import { courseActor } from '@/server/curriculum-identity'

const bodySchema = z.object({
  action: z.literal('setRules'),
  courseId: z.number().int().positive(),
  cooldownMinutes: z.number().int().nullable(),
  maxAttempts: z.number().int().nullable(),
})

export const GET = withRoute(async (req: Request) => {
  const actor = await courseActor(req)
  if (actor.role !== 'publisher') {
    throw new ApiError(
      403,
      'Exam attempts do not record who sat them yet, so only course staff can read them',
      undefined,
      'staff_only',
    )
  }
  const url = new URL(req.url)
  const courseId = Number(url.searchParams.get('courseId'))
  if (!Number.isInteger(courseId) || courseId <= 0) {
    return Response.json({ ok: false, error: 'pass courseId' }, { status: 400 })
  }
  const attemptRaw = url.searchParams.get('attemptId')
  if (attemptRaw !== null) {
    const res = reviewExamAttempt(courseId, Number(attemptRaw))
    if (res.ok) return Response.json({ ok: true, lines: res.lines })
    return Response.json(
      { ok: false, error: res.error },
      { status: res.error === 'not_found' ? 404 : 410 },
    )
  }
  const view = getExamAttempts(courseId)
  if (!view) return Response.json({ ok: false, error: 'unknown_course' }, { status: 404 })
  return Response.json({ ok: true, staff: actor.role === 'publisher', ...view })
})

export const POST = withRoute(async (req: Request) => {
  const actor = await courseActor(req)
  const body = await readJson(req, bodySchema)
  if (actor.role !== 'publisher') {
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
