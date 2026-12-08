/**
 * /api/curriculum/teaching: the teaching line of a course and the roster behind it (LMS-056,
 * LMS-205).
 *
 * GET returns who teaches the course now, who left and when, whether it is unstaffed, and the adds
 * and removals. Any signed-in account reads it: a learner is told who teaches their course, and an
 * unstaffed course says so.
 *
 * POST adds or removes a teacher. The authority is the COURSE, not the install (#7580): the install
 * owner, a teacher already on this course's roster, or an account holding a live staff grant on it.
 * `courses.staff` used to answer here, which made every holder a teacher of every course; the grant
 * table is what names the courses a staff seat covers, and `/api/curriculum/staff` is where one is
 * made. The actor is always the verified session, never a field: a body that names another account
 * as the actor is refused, and a `teacherId` is a target, not an actor. Removing a teacher deletes
 * nothing, and removing the last one leaves the course unstaffed, listed and readable, with new
 * enrolments paused.
 */
import { z } from 'zod'
import {
  addCourseTeacher,
  listTeachingRoster,
  removeCourseTeacher,
  teacherRoleOf,
  teachingAudit,
  teachingLineFor,
} from '@learning-hub/db/repos/course-teachers'
import { ApiError, withRoute } from '@/lib/api'
import { requireKeyHolds } from '@/lib/auth'
import { COURSE_STAFF_CAPABILITY, courseActor, readCourseJson } from '@/server/curriculum-identity'
import { isCourseStaffOn } from '@learning-hub/db/repos/course-staff-grants'
import { requireCourseStanding } from '@/server/course-scope'

export const access = {
  public: false,
  scope: 'actor',
  capabilities: ['content.read'],
} as const

const courseId = z.number().int().positive()

const bodySchema = z.discriminatedUnion('action', [
  z.object({
    action: z.literal('add'),
    courseId,
    teacherId: z.string().trim().min(1),
    teacherName: z.string().trim().min(1).max(120),
    role: z.enum(['owner', 'co_teacher', 'assistant']),
  }),
  z.object({
    action: z.literal('remove'),
    courseId,
    teacherId: z.string().trim().min(1),
    reason: z.string().trim().max(200).optional(),
  }),
])

/**
 * May this actor change who teaches this course? The install owner, a teacher already on the roster,
 * or a live staff grant on this course - never the capability on its own (#7580). A grantee may
 * manage the roster because a grant IS the course-scoped version of that power; the owner arm is
 * what keeps a course with no roster and no grant staffable at all.
 */
function canManageRoster(
  actor: Awaited<ReturnType<typeof courseActor>>,
  courseId: number,
): boolean {
  if (actor.principal.isOwner) return true
  if (teacherRoleOf(courseId, actor.actorId) !== null) return true
  return isCourseStaffOn(courseId, actor.actorId)
}

const STATUS: Record<string, number> = {
  unknown_course: 404,
  already_teaching: 409,
  not_teaching: 404,
  cannot_remove_owner: 403,
}

export const GET = withRoute(async (req: Request) => {
  const actor = await courseActor(req, 'content.read')
  const url = new URL(req.url)
  const raw = url.searchParams.get('courseId')
  const id = Number(raw)
  if (raw === null || !Number.isInteger(id) || id <= 0) {
    return Response.json({ ok: false, error: 'pass courseId' }, { status: 400 })
  }
  requireCourseStanding(actor, id)
  const line = teachingLineFor(id)
  return Response.json({
    ok: true,
    line,
    roster: listTeachingRoster(id),
    audit: teachingAudit(id),
    // Managing the roster is a seat on THIS course (#7580), which `canManageRoster` above asks:
    // the install owner, a teacher on the roster, or a live staff grant.
    canManage: canManageRoster(actor, id),
  })
})

export const POST = withRoute(async (req: Request) => {
  // #7744: this body's `role` is the new teacher's seat on the roster, not the caller's role, so the
  // actor binder must leave it alone. With the default it was replaced by the caller's CourseRole
  // and the roster row was inserted with `publisher` or `learner`, which `ROLE_OF_ROSTER` cannot map.
  const body = await readCourseJson(req, bodySchema, 'content.read', { rewriteRole: false })
  const actor = await courseActor(req, 'content.read')
  // A key is not a person on the roster: #7580 asks this route the course question, and a key
  // minted by a rostered teacher would inherit that role from its owner. `classroomStaff` has held a
  // key to this capability since it was written (server/classroom.ts); these routes ask it here too.
  requireKeyHolds(actor.principal, COURSE_STAFF_CAPABILITY)
  if (!canManageRoster(actor, body.courseId)) {
    throw new ApiError(
      403,
      'Only the install owner, a teacher on this course, or its staff can change who teaches it',
      undefined,
      'not_on_roster',
    )
  }
  requireCourseStanding(actor, body.courseId)
  const fail = (code: string) =>
    Response.json({ ok: false, error: code }, { status: STATUS[code] ?? 400 })
  if (body.action === 'add') {
    const res = addCourseTeacher({
      courseId: body.courseId,
      teacherId: body.teacherId,
      teacherName: body.teacherName,
      role: body.role,
      actorId: actor.actorId,
    })
    if (!res.ok) return fail(res.code)
    return Response.json({
      ok: true,
      id: res.id,
      restaffed: res.restaffed,
      line: teachingLineFor(body.courseId),
    })
  }
  // The actor's own role on this course decides what they may remove; a staff grant with no roster
  // row acts as the owner of THIS course, which is what the grant means (#7580).
  const actorRole = teacherRoleOf(body.courseId, actor.actorId) ?? 'owner'
  const res = removeCourseTeacher({
    courseId: body.courseId,
    teacherId: body.teacherId,
    actorId: actor.actorId,
    actorRole,
    reason: body.reason ?? null,
  })
  if (!res.ok) return fail(res.code)
  return Response.json({ ok: true, unstaffed: res.unstaffed, line: teachingLineFor(body.courseId) })
})
