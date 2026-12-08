/**
 * The signed-in learner's own record in one course (LMS-200, LMS-201). The learner is always the
 * verified caller: the request carries no learner id, and a body that names one is refused. GET
 * returns the record and where the retention window stands. POST records that the learner has read
 * the one warning before the window ends.
 *
 * A session, and no capability (ruled 2026-12-08). The row is the caller's own in one course, so
 * the course scopes it and the record itself names the learner: `getCourseRecord` takes the course
 * and the caller's actor id and cannot be asked for anybody else's. A workspace capability is the
 * wrong bound for that, because `content.read` is held by every reader of the workspace and says
 * nothing about whose record is being read - the route asked for one and it answered the wrong
 * question. What bounds the route is who is asking: a session. A key is refused outright, and the
 * refusal says so, because a key names its owner as the actor and any scope would let it read that
 * owner's record with no person present.
 */
import { z } from 'zod'
import { acknowledgeWarning, getCourseRecord } from '@learning-hub/db/repos/learner-record'
import { ApiError, readJson, withRoute } from '@/lib/api'
import { requireSessionOnly } from '@/server/handlers/api-keys/_session'
import { writeScope } from '@/server/write-scope'

export const access = { public: false, scope: 'actor' } as const

/** What a key is told here, in one sentence, so it does not go looking for a scope. */
const KEY_REFUSAL =
  "A learner record is the learner's own. Use a signed-in session; no key scope reaches one."

const bodySchema = z
  .object({ action: z.literal('ack'), courseId: z.number().int().positive() })
  .strict()

export const GET = withRoute(async (req: Request) => {
  const principal = requireSessionOnly(req, { allowMember: true, message: KEY_REFUSAL })
  const url = new URL(req.url)
  if (url.searchParams.has('userId') || url.searchParams.has('learnerId')) {
    throw new ApiError(403, 'The record is always your own', undefined, 'actor_mismatch')
  }
  const raw = url.searchParams.get('courseId')
  const courseId = Number(raw)
  if (raw === null || !Number.isInteger(courseId) || courseId <= 0) {
    return Response.json({ ok: false, error: 'pass courseId' }, { status: 400 })
  }
  // The record is the caller's own row, so what bounds the read is the workspace the course sits in:
  // another named workspace's course id answers unknown_course, the same 404 as a course that is
  // not there (#7089).
  const record = getCourseRecord(courseId, principal.actorId, Date.now(), undefined, undefined, {
    workspaceId: writeScope(principal).workspaceId,
  })
  if (!record) return Response.json({ ok: false, error: 'unknown_course' }, { status: 404 })
  return Response.json({ ok: true, record })
})

export const POST = withRoute(async (req: Request) => {
  const principal = requireSessionOnly(req, { allowMember: true, message: KEY_REFUSAL })
  const body = await readJson(req, bodySchema)
  const res = acknowledgeWarning(body.courseId, principal.actorId)
  if (res.ok) return Response.json({ ok: true })
  return Response.json(
    { ok: false, error: res.error },
    { status: res.error === 'unknown_course' ? 404 : 409 },
  )
})
