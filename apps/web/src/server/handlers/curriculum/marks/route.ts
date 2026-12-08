/**
 * The course marking scale, its rubrics and the release of a mark (LMS-150 to LMS-152).
 * GET reads the scale for a course or the mark for a submission; POST sets the scale, sets a
 * rubric, or releases a mark. Rounding happens on release, once, in the repo layer.
 *
 * Who may do it is the course's teaching roster, through `classroomStaff`: the roster row decides the
 * role, and the power comes from `can` in `@learning-hub/core/teaching/roles`. The route named the
 * install-level `courses.staff` capability before this, which a rostered co-teacher does not hold, so
 * the person the course assigns to mark was refused the scale and the release. A key is still held to
 * `courses.staff` by that same helper, so a key minted for another surface cannot read or set a
 * marking scale (#2816).
 *
 * The request may name a course, an assignment or a submission, and the roster is the course's, so
 * the assignment and submission branches resolve to their course first. A row that does not exist
 * answers the same 404 the repo would.
 */
import { z } from 'zod'
import {
  getRubric,
  markView,
  releaseMark,
  scaleView,
  setRubric,
  setScale,
} from '@learning-hub/db/repos/marks'
import { getAssignment } from '@learning-hub/db/repos/assignments'
import { courseOfSubmission } from '@learning-hub/db/repos/submissions'
import { ApiError, readJson, withRoute } from '@/lib/api'
import { requirePrincipal } from '@/lib/auth'
import { classroomStaff } from '@/server/classroom'
import { courseActor } from '@/server/curriculum-identity'

export const access = { public: false, scope: 'actor', capability: 'content.read' } as const

const id = z.number().int().positive()
const band = z.object({ from: z.number(), to: z.number(), label: z.string().trim().min(1).max(80) })
const level = z.object({
  id: z.string().trim().min(1).max(60),
  label: z.string().trim().min(1).max(80),
  points: z.number().min(0),
})
const criterion = z.object({
  id: z.string().trim().min(1).max(60),
  label: z.string().trim().min(1).max(120),
  levels: z.array(level).min(1),
})

const bodySchema = z.discriminatedUnion('action', [
  z.object({
    action: z.literal('scale'),
    courseId: id,
    kind: z.enum(['points', 'percentage', 'four_level']),
    bands: z.array(band),
    rounding: z.enum(['half_up', 'half_even']).default('half_up'),
    halfMarks: z.boolean().default(false),
    passThreshold: z.number().int().min(0).nullable().default(null),
    actorId: z.string().trim().min(1).optional(),
  }),
  z.object({ action: z.literal('rubric'), assignmentId: id, criteria: z.array(criterion).min(1) }),
  z.object({
    action: z.literal('release'),
    submissionId: id,
    raw: z.number().min(0).optional(),
    picks: z.array(z.object({ criterionId: z.string(), levelId: z.string() })).optional(),
    actorId: z.string().trim().min(1).optional(),
  }),
])

const STATUS: Record<string, number> = {
  not_found: 404,
  marks_released: 409,
  no_scale: 409,
  unmarked: 409,
  unknown_level: 400,
  half_not_allowed: 400,
  not_a_number: 400,
  bad_kind: 400,
  bad_bands: 400,
  label_required: 400,
  ranking_language: 400,
  bad_rounding: 400,
  not_a_boundary: 400,
  empty: 400,
  duplicate: 400,
  no_levels: 400,
  negative_points: 400,
  over_total: 400,
}

const missing = () => Response.json({ ok: false, error: 'not_found' }, { status: 404 })

export const GET = withRoute(async (req: Request) => {
  // Identity first, before any parameter is read, so an anonymous caller is refused for who it is.
  await courseActor(req, 'content.read')
  const url = new URL(req.url)
  const course = url.searchParams.get('courseId')
  const submission = url.searchParams.get('submissionId')
  const assignment = url.searchParams.get('assignmentId')
  if (assignment !== null) {
    const assignmentId = Number(assignment)
    if (!Number.isInteger(assignmentId) || assignmentId <= 0) {
      return Response.json({ ok: false, error: 'pass assignmentId' }, { status: 400 })
    }
    // The rubric is one per assessment, so the roster to ask is the course the assessment is on.
    const row = getAssignment(assignmentId)
    if (!row) return missing()
    await classroomStaff(req, row.courseId, 'grade')
    return Response.json({ ok: true, rubric: getRubric(assignmentId) })
  }
  if (course !== null) {
    const courseId = Number(course)
    if (!Number.isInteger(courseId) || courseId <= 0) {
      return Response.json({ ok: false, error: 'pass courseId' }, { status: 400 })
    }
    await classroomStaff(req, courseId, 'grade')
    return Response.json({ ok: true, ...scaleView(courseId) })
  }
  if (submission !== null) {
    const submissionId = Number(submission)
    if (!Number.isInteger(submissionId) || submissionId <= 0) {
      return Response.json({ ok: false, error: 'pass submissionId' }, { status: 400 })
    }
    const where = courseOfSubmission(submissionId)
    if (!where) return missing()
    await classroomStaff(req, where.courseId, 'grade')
    const view = markView(submissionId)
    if (!view) return missing()
    return Response.json({ ok: true, ...view })
  }
  return Response.json({ ok: false, error: 'pass courseId or submissionId' }, { status: 400 })
})

export const POST = withRoute(async (req: Request) => {
  // Identity first, then the body: the action decides which course's roster to ask and which power.
  requirePrincipal(req, { allowMember: true })
  const body = await readJson(req, bodySchema)
  // Every action names something other than a course except the scale, so the roster to ask is the
  // course the assignment or the submission is on.
  let courseId: number
  if (body.action === 'scale') {
    courseId = body.courseId
  } else if (body.action === 'rubric') {
    const row = getAssignment(body.assignmentId)
    if (!row) return missing()
    courseId = row.courseId
  } else {
    const where = courseOfSubmission(body.submissionId)
    if (!where) return missing()
    courseId = where.courseId
  }
  // The scale is one per course and reshapes how every mark is read, so it asks for the owner's
  // `settings` power. Setting a rubric and releasing a mark are marking work, which a co-teacher does.
  const { actor } = await classroomStaff(
    req,
    courseId,
    body.action === 'scale' ? 'settings' : 'grade',
  )
  // The actor is the verified account. A body that names someone else is refused rather than
  // rewritten, which is what `readCourseJson` did for this route.
  // The `rubric` action carries no actor field at all, so the claim is read only where the schema
  // has one: `body.actorId` on the union was a type error, and one that made the whole route fail to
  // typecheck rather than a check that never fired.
  const namedActor = 'actorId' in body ? body.actorId : undefined
  if (namedActor !== undefined && namedActor !== actor.actorId) {
    throw new ApiError(403, 'not your account', undefined, 'actor_mismatch')
  }
  const actorId = actor.actorId
  const fail = (error: { code: string; detail?: string; affected?: number }) =>
    Response.json(
      { ok: false, error: error.code, detail: { ...error, code: error.code } },
      { status: STATUS[error.code] ?? 400 },
    )
  switch (body.action) {
    case 'scale': {
      const res = setScale(
        body.courseId,
        {
          kind: body.kind,
          bands: body.bands,
          rounding: body.rounding,
          halfMarks: body.halfMarks,
          passThreshold: body.passThreshold,
        },
        actorId,
      )
      return res.ok ? Response.json({ ok: true, ...res.view }) : fail(res)
    }
    case 'rubric': {
      const res = setRubric(body.assignmentId, body.criteria)
      return res.ok ? Response.json({ ok: true, rubric: res.rubric }) : fail(res)
    }
    case 'release': {
      const res = releaseMark(body.submissionId, { raw: body.raw, picks: body.picks }, actorId)
      return res.ok ? Response.json({ ok: true, ...res.view }) : fail(res)
    }
  }
})
