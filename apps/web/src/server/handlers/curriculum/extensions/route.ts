/**
 * Extensions on one assignment (LMS-168). GET reads the assignment's due time, every learner's due
 * time and each extension with its completion flag; POST grants or withdraws one.
 */
import { z } from 'zod'
import {
  extensionView,
  grantExtensionDetailed,
  withdrawExtension,
} from '@learning-hub/db/repos/extensions'
import { withRoute } from '@/lib/api'
import { withAccess } from '@/server/route-access'
import { courseActor, readCourseJson } from '@/server/curriculum-identity'

/** Access declaration (PRM-080): a workspace route, denied by default. */
export const access = {
  visibility: 'workspace' as const,
  capability: 'courses.staff',
}

const bodySchema = z.discriminatedUnion('action', [
  z.object({
    action: z.literal('grant'),
    assignmentId: z.number().int().positive(),
    userId: z.string().trim().min(1),
    dueAt: z.number().int().positive(),
    reason: z.string().max(500),
    note: z.string().max(500).optional(),
    grantedBy: z.string().trim().min(1),
  }),
  z.object({
    action: z.literal('withdraw'),
    extensionId: z.number().int().positive(),
  }),
])

const STATUS: Record<string, number> = {
  not_found: 404,
  already_withdrawn: 409,
  reason_required: 400,
  note_too_long: 400,
  past_time: 400,
  past_course_end: 400,
  not_later: 400,
}

export const GET = withRoute(withAccess(access, async (req: Request) => {
  // Every learner's due time and every extension on the assignment, which is staff work: a learner's
  // own extension is read on their own line, not here.
  await courseActor(req, 'courses.staff')
  const raw = new URL(req.url).searchParams.get('assignmentId')
  const assignmentId = Number(raw)
  if (raw === null || !Number.isInteger(assignmentId) || assignmentId <= 0) {
    return Response.json({ ok: false, error: 'pass assignmentId' }, { status: 400 })
  }
  const view = extensionView(assignmentId)
  if (!view) return Response.json({ ok: false, error: 'not_found' }, { status: 404 })
  return Response.json({ ok: true, ...view })
}))

export const POST = withRoute(withAccess(access, async (req: Request) => {
  const body = await readCourseJson(req, bodySchema, 'courses.staff')
  const fail = (error: { code: string; detail?: string }) =>
    Response.json(
      { ok: false, error: error.code, detail: { ...error, code: error.code } },
      { status: STATUS[error.code] ?? 400 },
    )
  if (body.action === 'grant') {
    const res = grantExtensionDetailed({
      assignmentId: body.assignmentId,
      userId: body.userId,
      dueAt: body.dueAt,
      reason: body.reason,
      note: body.note,
      grantedBy: body.grantedBy,
    })
    return res.ok ? Response.json({ ok: true, ...res.view }) : fail(res)
  }
  const res = withdrawExtension(body.extensionId)
  return res.ok ? Response.json({ ok: true, ...res.view }) : fail(res)
}))
