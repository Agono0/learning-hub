/**
 * /api/curriculum/assignments: writing an assignment and what a learner may read (spec LMS-090).
 * Publishing needs a due date with its zone and a points maximum, and the refusal names both. A
 * learner sees a published assignment only, so a draft answers 404 even through a direct id.
 */
import { z } from 'zod'
import {
  createAssignment,
  deleteAssignment,
  getAssignmentForLearner,
  listAssignments,
  publishAssignment,
  updateAssignment,
} from '@learning-hub/db'
import { readJson, withRoute } from '@/lib/api'

const id = z.number().int().positive()
const kind = z.enum(['text', 'file', 'files', 'project_stage'])

const bodySchema = z.discriminatedUnion('action', [
  z.object({
    action: z.literal('create'),
    courseId: id,
    title: z.string().trim().min(1).max(200),
    instructions: z.string().max(20_000).optional(),
    dueAt: z.number().int().optional(),
    zone: z.string().trim().min(1).max(60).optional(),
    pointsMax: z.number().int().optional(),
    submissionKind: kind.optional(),
    rubricId: z.string().trim().max(80).optional(),
    publish: z.boolean().optional(),
  }),
  z.object({
    action: z.literal('update'),
    id,
    title: z.string().trim().min(1).max(200).optional(),
    instructions: z.string().max(20_000).optional(),
    dueAt: z.number().int().nullable().optional(),
    zone: z.string().trim().min(1).max(60).nullable().optional(),
    pointsMax: z.number().int().nullable().optional(),
    submissionKind: kind.optional(),
    rubricId: z.string().trim().max(80).nullable().optional(),
    submissionCount: z.number().int().min(0).default(0),
  }),
  z.object({ action: z.literal('publish'), id }),
  z.object({ action: z.literal('delete'), id }),
])

const STATUS: Record<string, number> = {
  not_found: 404,
  unknown_course: 404,
  missing_fields: 400,
  bad_points: 400,
  bad_kind: 400,
  points_locked: 409,
}

export const GET = withRoute(async (req: Request) => {
  const url = new URL(req.url)
  const one = url.searchParams.get('id')
  if (one !== null) {
    const numeric = Number(one)
    if (!Number.isInteger(numeric) || numeric <= 0) {
      return Response.json({ ok: false, error: 'pass id' }, { status: 400 })
    }
    const assignment = getAssignmentForLearner(numeric)
    return assignment
      ? Response.json({ ok: true, assignment })
      : Response.json({ ok: false, error: 'not_found' }, { status: 404 })
  }
  const courseId = Number(url.searchParams.get('courseId'))
  if (!Number.isInteger(courseId) || courseId <= 0) {
    return Response.json({ ok: false, error: 'pass courseId' }, { status: 400 })
  }
  return Response.json({ ok: true, assignments: listAssignments(courseId) })
})

export const POST = withRoute(async (req: Request) => {
  const body = await readJson(req, bodySchema)
  const now = Date.now()
  const fail = (error: { code: string }) =>
    Response.json(
      { ok: false, error: error.code, detail: error },
      { status: STATUS[error.code] ?? 400 },
    )
  switch (body.action) {
    case 'create': {
      const res = createAssignment(
        {
          courseId: body.courseId,
          title: body.title,
          instructions: body.instructions,
          dueAt: body.dueAt ?? null,
          zone: body.zone ?? null,
          pointsMax: body.pointsMax ?? null,
          submissionKind: body.submissionKind,
          rubricId: body.rubricId ?? null,
          state: body.publish ? 'published' : 'draft',
        },
        now,
      )
      return res.ok ? Response.json({ ok: true, id: res.id }) : fail(res.error)
    }
    case 'update': {
      const { action: _action, id: assignmentId, submissionCount, ...patch } = body
      const res = updateAssignment(assignmentId, patch, submissionCount, now)
      return res.ok ? Response.json({ ok: true }) : fail(res.error)
    }
    case 'publish': {
      const res = publishAssignment(body.id, now)
      return res.ok ? Response.json({ ok: true, publishedAt: now }) : fail(res.error)
    }
    case 'delete':
      return deleteAssignment(body.id) ? Response.json({ ok: true }) : fail({ code: 'not_found' })
  }
})
