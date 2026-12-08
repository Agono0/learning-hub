/**
 * /api/curriculum/staff: the staff seat on one course (#7580).
 *
 * `courses.staff` says what a person may do, never which course. This route is how a course's owner
 * or a teacher already on its roster gives that seat for THIS course, and how they take it back.
 * `courseRoleOf` and `classroomStaff` ask the grant rather than the capability, so a capability
 * holder with no row here holds nothing on this course.
 *
 * The gate is deliberately narrower than the capability: only the install owner and a teacher on
 * this course's roster may grant or revoke. A grantee can teach the course; it cannot hand the seat
 * on to somebody else, because a seat that can reproduce itself is the capability again with extra
 * steps.
 */
import { z } from 'zod'
import { teacherRoleOf } from '@learning-hub/db/repos/course-teachers'
import {
  grantCourseStaff,
  listCourseStaff,
  revokeCourseStaff,
} from '@learning-hub/db/repos/course-staff-grants'
import { ApiError, readJson, withRoute } from '@/lib/api'
import { courseActor } from '@/server/curriculum-identity'
import { requireCourseStanding } from '@/server/course-scope'

export const access = {
  public: false,
  scope: 'actor',
  capabilities: ['content.read', 'courses.staff'],
} as const

const bodySchema = z
  .object({
    courseId: z.number().int().positive(),
    actorId: z.string().trim().min(1),
  })
  .strict()

/** The install owner, or a teacher on this course's roster - never a grantee. */
function requireGrantAuthority(
  actor: Awaited<ReturnType<typeof courseActor>>,
  courseId: number,
): void {
  if (actor.principal.isOwner) return
  if (teacherRoleOf(courseId, actor.actorId) !== null) return
  throw new ApiError(
    403,
    'Only the install owner or a teacher on this course can change who holds its staff seat',
    undefined,
    'not_on_roster',
  )
}

export const GET = withRoute(async (req: Request) => {
  const actor = await courseActor(req, 'content.read')
  const raw = new URL(req.url).searchParams.get('courseId')
  const courseId = Number(raw)
  if (raw === null || !Number.isInteger(courseId) || courseId <= 0) {
    return Response.json({ ok: false, error: 'pass courseId' }, { status: 400 })
  }
  requireCourseStanding(actor, courseId)
  return Response.json({ ok: true, staff: listCourseStaff(courseId) })
})

export const POST = withRoute(async (req: Request) => {
  const actor = await courseActor(req, 'courses.staff')
  const body = await readJson(req, bodySchema)
  requireGrantAuthority(actor, body.courseId)
  requireCourseStanding(actor, body.courseId)
  const res = grantCourseStaff({
    courseId: body.courseId,
    actorId: body.actorId,
    grantedBy: actor.actorId,
  })
  return Response.json({ ok: true, granted: res.granted, staff: listCourseStaff(body.courseId) })
})

export const DELETE = withRoute(async (req: Request) => {
  const actor = await courseActor(req, 'courses.staff')
  const body = await readJson(req, bodySchema)
  requireGrantAuthority(actor, body.courseId)
  requireCourseStanding(actor, body.courseId)
  const res = revokeCourseStaff({
    courseId: body.courseId,
    actorId: body.actorId,
    revokedBy: actor.actorId,
  })
  return Response.json({ ok: true, revoked: res.revoked, staff: listCourseStaff(body.courseId) })
})
