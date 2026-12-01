/**
 * The course marking scale, its rubrics and the release of a mark (LMS-150 to LMS-152).
 * GET reads the scale for a course or the mark for a submission; POST sets the scale, sets a
 * rubric, or releases a mark. Rounding happens on release, once, in the repo layer.
 */
import { z } from 'zod'
import { getRubric, markView, releaseMark, scaleView, setRubric, setScale } from '@learning-hub/db'
import { withRoute } from '@/lib/api'
import { courseActor, readCourseJson } from '@/server/curriculum-identity'
import { readJson, withRoute } from '@/lib/api'
import { bindCourseActor } from '@/server/curriculum-identity'
import { requirePrincipal } from '@/lib/auth'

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
    actorId: z.string().trim().min(1),
  }),
  z.object({ action: z.literal('rubric'), assignmentId: id, criteria: z.array(criterion).min(1) }),
  z.object({
    action: z.literal('release'),
    submissionId: id,
    raw: z.number().min(0).optional(),
    picks: z.array(z.object({ criterionId: z.string(), levelId: z.string() })).optional(),
    actorId: z.string().trim().min(1),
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

export const GET = withRoute(async (req: Request) => {
  await courseActor(req)
  requirePrincipal(req)
  const url = new URL(req.url)
  const course = url.searchParams.get('courseId')
  const submission = url.searchParams.get('submissionId')
  const assignment = url.searchParams.get('assignmentId')
  if (assignment !== null) {
    const assignmentId = Number(assignment)
    if (!Number.isInteger(assignmentId) || assignmentId <= 0) {
      return Response.json({ ok: false, error: 'pass assignmentId' }, { status: 400 })
    }
    return Response.json({ ok: true, rubric: getRubric(assignmentId) })
  }
  if (course !== null) {
    const courseId = Number(course)
    if (!Number.isInteger(courseId) || courseId <= 0) {
      return Response.json({ ok: false, error: 'pass courseId' }, { status: 400 })
    }
    return Response.json({ ok: true, ...scaleView(courseId) })
  }
  if (submission !== null) {
    const submissionId = Number(submission)
    if (!Number.isInteger(submissionId) || submissionId <= 0) {
      return Response.json({ ok: false, error: 'pass submissionId' }, { status: 400 })
    }
    const view = markView(submissionId)
    if (!view) return Response.json({ ok: false, error: 'not_found' }, { status: 404 })
    return Response.json({ ok: true, ...view })
  }
  return Response.json({ ok: false, error: 'pass courseId or submissionId' }, { status: 400 })
})

export const POST = withRoute(async (req: Request) => {
  const body = await readCourseJson(req, bodySchema)
  requirePrincipal(req)
  const body = await readJson(req, bodySchema)
  await bindCourseActor(req, body)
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
        body.actorId,
      )
      return res.ok ? Response.json({ ok: true, ...res.view }) : fail(res)
    }
    case 'rubric': {
      const res = setRubric(body.assignmentId, body.criteria)
      return res.ok ? Response.json({ ok: true, rubric: res.rubric }) : fail(res)
    }
    case 'release': {
      const res = releaseMark(body.submissionId, { raw: body.raw, picks: body.picks }, body.actorId)
      return res.ok ? Response.json({ ok: true, ...res.view }) : fail(res)
    }
  }
})
