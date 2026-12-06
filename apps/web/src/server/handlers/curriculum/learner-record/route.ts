/**
 * The signed-in learner's own record in one course (LMS-200, LMS-201). The learner is always the
 * verified caller: the request carries no learner id, and a body that names one is refused. GET
 * returns the record and where the retention window stands. POST records that the learner has read
 * the one warning before the window ends.
 */
import { z } from 'zod'
import { acknowledgeWarning, getCourseRecord } from '@learning-hub/db/repos/learner-record'
import { ApiError, readJson, withRoute } from '@/lib/api'
import { courseActor } from '@/server/curriculum-identity'

const bodySchema = z
  .object({ action: z.literal('ack'), courseId: z.number().int().positive() })
  .strict()

export const GET = withRoute(async (req: Request) => {
  const actor = await courseActor(req, 'content.read')
  const url = new URL(req.url)
  if (url.searchParams.has('userId') || url.searchParams.has('learnerId')) {
    throw new ApiError(403, 'The record is always your own', undefined, 'actor_mismatch')
  }
  const raw = url.searchParams.get('courseId')
  const courseId = Number(raw)
  if (raw === null || !Number.isInteger(courseId) || courseId <= 0) {
    return Response.json({ ok: false, error: 'pass courseId' }, { status: 400 })
  }
  const record = getCourseRecord(courseId, actor.actorId)
  if (!record) return Response.json({ ok: false, error: 'unknown_course' }, { status: 404 })
  return Response.json({ ok: true, record })
})

export const POST = withRoute(async (req: Request) => {
  const actor = await courseActor(req, 'study.state')
  const body = await readJson(req, bodySchema)
  const res = acknowledgeWarning(body.courseId, actor.actorId)
  if (res.ok) return Response.json({ ok: true })
  return Response.json(
    { ok: false, error: res.error },
    { status: res.error === 'unknown_course' ? 404 : 409 },
  )
})
