/**
 * /api/curriculum/teaching: the teaching line of a course and the roster behind it (LMS-056,
 * LMS-205).
 *
 * GET returns who teaches the course now, who left and when, whether it is unstaffed, and the adds
 * and removals. Any signed-in account reads it: a learner is told who teaches their course, and an
 * unstaffed course says so.
 *
 * POST adds or removes a teacher and requires the course staff capability. The actor is always the
 * verified session, never a field: a body that names another account as the actor is refused, and a
 * `teacherId` is a target, not an actor. Removing a teacher deletes nothing, and removing the last
 * one leaves the course unstaffed, listed and readable, with new enrolments paused.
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
import { courseActor, readCourseJson } from '@/server/curriculum-identity'
import { requireCourseStanding } from '@/server/course-scope'

export const access = {
  public: false,
  scope: 'actor',
  capabilities: ['content.read', 'courses.staff'],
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
    // Managing the roster is the course staff capability, derived from the principal.
    canManage: actor.role === 'publisher',
  })
})

export const POST = withRoute(async (req: Request) => {
  const body = await readCourseJson(req, bodySchema, 'courses.staff')
  const actor = await courseActor(req, 'courses.staff')
  if (actor.role !== 'publisher') {
    throw new ApiError(403, 'Only course staff can change who teaches a course')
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
  // The actor's own role on this course decides what they may remove; staff with no roster row act
  // as the owner, because holding the capability is what lets them manage the course at all.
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
