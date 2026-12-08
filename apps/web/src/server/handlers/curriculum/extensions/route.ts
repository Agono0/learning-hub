/**
 * Extensions on one assignment (LMS-168). GET reads the assignment's due time, every learner's due
 * time and each extension with its completion flag; POST grants or withdraws one.
 *
 * Who may do it is the course's teaching roster, through `classroomStaff`, which asks
 * `can(role, 'grade')` from `@learning-hub/core/teaching/roles`. The route asked for the
 * install-level `courses.staff` capability before this, which a rostered co-teacher does not hold, so
 * the person the course assigns to teach was refused the extensions on their own assignment. A key is
 * still held to `courses.staff` by that same helper.
 *
 * A grant names the assignment and a withdrawal names the extension, so each resolves to its course
 * first: `getAssignment` for the one, `courseOfExtension` for the other.
 */
import { z } from 'zod'
import {
  extensionView,
  grantExtensionDetailed,
  withdrawExtension,
} from '@learning-hub/db/repos/extensions'
import { getAssignment } from '@learning-hub/db/repos/assignments'
import { courseOfExtension } from '@learning-hub/db/repos/extensions'
import { ApiError, readJson, withRoute } from '@/lib/api'
import { requirePrincipal } from '@/lib/auth'
import { classroomStaff } from '@/server/classroom'
import { courseActor } from '@/server/curriculum-identity'

/** Access declaration (PRM-080): a workspace route, denied by default. */
export const access = {
  visibility: 'workspace' as const,
  // What the gate asks. It said `courses.staff` while the route asked for that capability; the gate
  // is the course's roster now, and the capability it reads is `content.read`, so the declaration
  // says the same thing the route does rather than overstating it.
  capability: 'content.read',
}

const bodySchema = z.discriminatedUnion('action', [
  z.object({
    action: z.literal('grant'),
    assignmentId: z.number().int().positive(),
    userId: z.string().trim().min(1),
    dueAt: z.number().int().positive(),
    reason: z.string().max(500),
    note: z.string().max(500).optional(),
    grantedBy: z.string().trim().min(1).optional(),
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

const missing = () => Response.json({ ok: false, error: 'not_found' }, { status: 404 })

export const GET = withRoute(async (req: Request) => {
  // Every learner's due time and every extension on the assignment, which is staff work: a learner's
  // own extension is read on their own line, not here. Identity first, before the parameter.
  await courseActor(req, 'content.read')
  const raw = new URL(req.url).searchParams.get('assignmentId')
  const assignmentId = Number(raw)
  if (raw === null || !Number.isInteger(assignmentId) || assignmentId <= 0) {
    return Response.json({ ok: false, error: 'pass assignmentId' }, { status: 400 })
  }
  // The roster to ask is the course the assignment is on. An assignment that does not exist answers
  // the same 404 the view would, rather than a refusal that confirms it exists.
  const assignment = getAssignment(assignmentId)
  if (!assignment) return missing()
  await classroomStaff(req, assignment.courseId, 'grade')
  const view = extensionView(assignmentId)
  if (!view) return missing()
  return Response.json({ ok: true, ...view })
})

export const POST = withRoute(async (req: Request) => {
  // Identity first, then the body: the action decides which row names the course to ask about.
  requirePrincipal(req, { allowMember: true })
  const body = await readJson(req, bodySchema)
  let courseId: number
  if (body.action === 'grant') {
    const assignment = getAssignment(body.assignmentId)
    if (!assignment) return missing()
    courseId = assignment.courseId
  } else {
    const where = courseOfExtension(body.extensionId)
    if (!where) return missing()
    courseId = where.courseId
  }
  const { actor } = await classroomStaff(req, courseId, 'grade')
  // The person who granted an extension is the verified account. A body that names someone else is
  // refused rather than rewritten, which is what `readCourseJson` did for this route.
  if (body.action === 'grant' && body.grantedBy !== undefined && body.grantedBy !== actor.actorId) {
    throw new ApiError(403, 'not your account', undefined, 'actor_mismatch')
  }
  const grantedBy = actor.actorId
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
      grantedBy,
    })
    return res.ok ? Response.json({ ok: true, ...res.view }) : fail(res)
  }
  const res = withdrawExtension(body.extensionId)
  return res.ok ? Response.json({ ok: true, ...res.view }) : fail(res)
})
