/**
 * /api/curriculum/enrolments: enrolling in a course and who may open it (spec LMS-083). Only a
 * published course enrols; the rule is open, by invite or by teacher approval and the page states
 * which before the learner acts. Leaving keeps progress readable for 90 days, an archived course
 * keeps progress readable and opens no new lesson, and no step here charges anything.
 */
import { z } from 'zod'
import {
  approveEnrolment,
  archiveCourse,
  courseEnrolmentView,
  enrolInCourse,
  leaveCourse,
  listCourseEnrolments,
  listEnrolableCourses,
  listLearnerCourses,
  publishCourse,
  setCourseEnrolmentMode,
} from '@learning-hub/db/repos/enrollments'
import { ApiError, readJson, withRoute } from '@/lib/api'
import { isCourseStaff } from '@/server/classroom'
import { courseActor } from '@/server/curriculum-identity'
import { requireCourseStanding } from '@/server/course-scope'
import { writeScope } from '@/server/write-scope'
import { requirePrincipal } from '@/lib/auth'
import { requireSessionOnly } from '@/server/handlers/api-keys/_session'

export const access = {
  public: false,
  scope: 'actor',
  // `study.state` was here and no branch asks for it since #7526 moved the course-changing actions
  // onto the staff capability, which #7776 then replaced with the course question below.
  capabilities: ['content.read'],
} as const

const courseId = z.number().int().positive()

const bodySchema = z.discriminatedUnion('action', [
  z.object({ action: z.literal('enrol'), courseId, invited: z.boolean().optional() }),
  z.object({ action: z.literal('leave'), courseId }),
  z.object({ action: z.literal('approve'), courseId, userId: z.string().trim().min(1) }),
  z.object({ action: z.literal('mode'), courseId, mode: z.enum(['open', 'invite', 'approval']) }),
  z.object({ action: z.literal('publish'), courseId }),
  z.object({ action: z.literal('archive'), courseId }),
])

const STATUS: Record<string, number> = {
  unknown_course: 404,
  not_published: 409,
  archived: 409,
  invite_required: 403,
  already_enrolled: 409,
  already_requested: 409,
  not_active: 409,
  not_requested: 409,
  // No teacher is left: the course is still listed and readable, and takes no new learner (LMS-205).
  unstaffed: 409,
}

export const GET = withRoute(async (req: Request) => {
  const principal = requirePrincipal(req, { capability: 'content.read', allowMember: true })
  const LEARNER = (await courseActor(req, 'content.read')).actorId
  const url = new URL(req.url)
  const raw = url.searchParams.get('courseId')
  const now = Date.now()
  if (raw === null) {
    if (url.searchParams.get('browse') === '1') {
      return Response.json({
        ok: true,
        courses: listEnrolableCourses(
          writeScope((await courseActor(req, 'content.read')).principal),
        ),
      })
    }
    return Response.json({ ok: true, courses: listLearnerCourses(LEARNER, now) })
  }
  const id = Number(raw)
  if (!Number.isInteger(id) || id <= 0) {
    return Response.json({ ok: false, error: 'pass courseId' }, { status: 400 })
  }
  // Who the course has, for course staff only: a learner reads their own view below and never the
  // list of everybody else. The role is derived from the verified principal, never from the request.
  if (url.searchParams.get('roster') === '1') {
    const actor = await courseActor(req, 'content.read')
    // #7580: the roster of THIS course, so the grant on this course answers, not the capability.
    if (!isCourseStaff(actor, id)) {
      throw new ApiError(403, 'Only course staff can do that', undefined, 'staff_only')
    }
    return Response.json({ ok: true, learners: listCourseEnrolments(id) })
  }
  // This view is what the enrol page shows before anyone is on the course, so it is the catalogue
  // rule rather than course standing: the caller's own course, or a published one in their
  // workspace (#7089). Another named workspace's course answers unknown_course.
  const view = courseEnrolmentView(id, LEARNER, now, undefined, {
    workspaceId: writeScope(principal).workspaceId,
    actorId: LEARNER,
  })
  if (!view) return Response.json({ ok: false, error: 'unknown_course' }, { status: 404 })
  return Response.json({ ok: true, view })
})

export const POST = withRoute(async (req: Request) => {
  // Identity first, so a caller with no session (or a bad one) is refused for who it is rather than
  // for what it sent. The action then decides the rest. Enrolling and leaving are the learner's own
  // act on their own row, so they are a session's to make: a key names its owner as the actor and
  // would act as them silently, which is a surface this route never had.
  //
  // No capability is named on that check, and that is the rule rather than an omission (ruled
  // 2026-12-08). A capability in front of it answers a key by its scope, and a key without the scope
  // reads `capability_missing`, which tells the caller to mint one that works. There is none:
  // enrolment is not a key's to make, and the refusal says so in as many words. Approving, changing
  // the mode, publishing and archiving change the course itself and stay on the staff capability.
  requirePrincipal(req, { allowMember: true })
  const body = await readJson(req, bodySchema)
  if (body.action === 'enrol' || body.action === 'leave')
    requireSessionOnly(req, {
      allowMember: true,
      message:
        "An API key cannot change enrolment. Enrolling and leaving are the learner's own row, so they take a signed-in session, and no key scope makes one.",
    })
  else {
    // #7776: the four actions that change a course ask the COURSE. The capability alone used to be
    // the only gate, so a holder of `courses.staff` in another workspace could approve, re-mode,
    // publish or archive any course id in the install. #7526 moved these actions onto the right
    // capability and stopped before asking the right course; this is the other half, as #7580 did
    // for the rest of the family.
    const actor = await courseActor(req, 'content.read')
    requireCourseStanding(actor, body.courseId)
    if (!isCourseStaff(actor, body.courseId)) {
      throw new ApiError(403, 'Only course staff can do that', undefined, 'staff_only')
    }
  }
  const LEARNER = (await courseActor(req, 'content.read')).actorId
  const now = Date.now()
  const fail = (code: string) =>
    Response.json({ ok: false, error: code }, { status: STATUS[code] ?? 400 })
  switch (body.action) {
    case 'enrol': {
      const res = enrolInCourse(
        { courseId: body.courseId, userId: LEARNER, invited: body.invited },
        now,
      )
      return res.ok ? Response.json(res) : fail(res.error.code)
    }
    case 'leave': {
      const res = leaveCourse({ courseId: body.courseId, userId: LEARNER }, now)
      return res.ok ? Response.json(res) : fail(res.error.code)
    }
    case 'approve': {
      const res = approveEnrolment({ courseId: body.courseId, userId: body.userId }, now)
      return res.ok ? Response.json(res) : fail(res.error.code)
    }
    case 'mode':
      return setCourseEnrolmentMode(body.courseId, body.mode)
        ? Response.json({ ok: true, mode: body.mode })
        : fail('unknown_course')
    case 'publish': {
      const res = publishCourse(body.courseId, now, undefined, LEARNER)
      if (res.ok) return Response.json({ ok: true, publishedAt: res.publishedAt })
      return Response.json(
        {
          ok: false,
          error: res.code,
          detail: { code: res.code, field: res.field, missing: res.missing },
        },
        { status: res.code === 'unknown_course' ? 404 : 400 },
      )
    }
    case 'archive':
      return archiveCourse(body.courseId, now)
        ? Response.json({ ok: true, archivedAt: now })
        : fail('unknown_course')
  }
})
