/**
 * /api/curriculum/pass-mark (LMS-027, LMS-225). GET returns the mark in force for a course, the
 * mark in its spec, the course's own mark and the change history. POST sets the course's own mark
 * as a percent with up to two decimals, or clears it to fall back to the spec, for course staff
 * only. A change changes nothing else: it returns how many issued certificates are under the new
 * mark, and re-issues or revokes none. The actor is the verified caller.
 */
import { z } from 'zod'
import { getPassMarkView, percentToFraction, setPassMark } from '@learning-hub/db/repos/pass-marks'
import { ApiError, readJson, withRoute } from '@/lib/api'
import { requireKeyHolds } from '@/lib/auth'
import { isCourseStaff } from '@/server/classroom'
import { COURSE_STAFF_CAPABILITY, courseActor } from '@/server/curriculum-identity'
import { requireCourseStanding } from '@/server/course-scope'

export const access = {
  public: false,
  scope: 'actor',
  capabilities: ['content.read', 'courses.staff'],
} as const

const bodySchema = z
  .object({
    courseId: z.number().int().positive(),
    /** A percent from 0.01 to 100 with at most two decimals, or null to clear. */
    percent: z.number().min(0).max(100).nullable(),
  })
  .strict()

const STATUS: Record<string, number> = { unknown_course: 404, no_exam: 409, bad_mark: 400 }

export const GET = withRoute(async (req: Request) => {
  const actor = await courseActor(req, 'content.read')
  const q = new URL(req.url).searchParams
  if (q.has('userId') || q.has('actorId')) {
    throw new ApiError(403, 'The caller is always you', undefined, 'actor_mismatch')
  }
  const id = Number(q.get('courseId'))
  if (!Number.isInteger(id) || id <= 0) {
    return Response.json({ ok: false, error: 'pass courseId' }, { status: 400 })
  }
  requireCourseStanding(actor, id)
  const view = getPassMarkView(id)
  if (!view) return Response.json({ ok: false, error: 'unknown_course' }, { status: 404 })
  const staff = isCourseStaff(actor, id)
  return Response.json({ ok: true, staff, view: staff ? view : { ...view, history: [] } })
})

export const POST = withRoute(async (req: Request) => {
  const actor = await courseActor(req, 'content.read')
  // A key is not a person on the roster: #7580 asks this route the course question, and a key
  // minted by a rostered teacher would inherit that role from its owner. `classroomStaff` has held a
  // key to this capability since it was written (server/classroom.ts); these routes ask it here too.
  requireKeyHolds(actor.principal, COURSE_STAFF_CAPABILITY)
  const body = await readJson(req, bodySchema)
  requireCourseStanding(actor, body.courseId)
  // #7580: the question is the course, not the capability. A rostered teacher or a holder of a
  // staff grant on THIS course may set its pass mark; the install-wide capability may not.
  if (!isCourseStaff(actor, body.courseId)) {
    throw new ApiError(403, 'Only course staff can do that', undefined, 'staff_only')
  }
  const mark = body.percent === null ? null : percentToFraction(body.percent)
  // The guard above proved the seat, so the repo is told the actor is staff of this course.
  const res = setPassMark(body.courseId, mark, { id: actor.actorId, role: 'publisher' })
  if (res.ok) return Response.json({ ok: true, result: res.value })
  return Response.json(
    { ok: false, error: res.error.code },
    { status: STATUS[res.error.code] ?? 400 },
  )
})
