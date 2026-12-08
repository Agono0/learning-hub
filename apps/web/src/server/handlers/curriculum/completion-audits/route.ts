/**
 * Completion audits (LMS-130, LMS-135, LMS-136). GET returns the course rule, the newest audit
 * (with an out-of-date flag) and, for course staff, the log. POST runs an audit, which any signed-in
 * person may do because it only reports, or sets the rule, which is course staff only. The actor is
 * the verified caller, never a field.
 */
import { z } from 'zod'
import {
  getAudit,
  getRule,
  latestAudit,
  listAuditLog,
  runAudit,
  setCompletionRule,
} from '@learning-hub/db/repos/completion-audits'
import { ApiError, readJson, withRoute } from '@/lib/api'
import { isCourseStaff } from '@/server/classroom'
import { courseActor } from '@/server/curriculum-identity'
import { requireCourseStanding } from '@/server/course-scope'

export const access = { public: false, scope: 'actor', capability: 'content.read' } as const

const fraction = z.number().min(0).max(1)
const bodySchema = z.discriminatedUnion('action', [
  z.object({ action: z.literal('run'), courseId: z.number().int().positive() }),
  z.object({
    action: z.literal('setRule'),
    courseId: z.number().int().positive(),
    minLessonCompletion: fraction,
    requireFinalExam: z.boolean(),
    examPassScore: fraction,
    requireProjects: z.boolean(),
  }),
])

const STATUS: Record<string, number> = { unknown_course: 404, not_found: 404, bad_rule: 400 }

function courseIdOf(req: Request): number | null {
  const raw = new URL(req.url).searchParams.get('courseId')
  const id = Number(raw)
  return raw !== null && Number.isInteger(id) && id > 0 ? id : null
}

export const GET = withRoute(async (req: Request) => {
  const actor = await courseActor(req, 'content.read')
  const courseId = courseIdOf(req)
  if (courseId === null)
    return Response.json({ ok: false, error: 'pass courseId' }, { status: 400 })
  requireCourseStanding(actor, courseId)
  const staff = isCourseStaff(actor, courseId)
  const auditId = Number(new URL(req.url).searchParams.get('auditId'))
  const audit =
    Number.isInteger(auditId) && auditId > 0 ? getAudit(courseId, auditId) : latestAudit(courseId)
  return Response.json({
    ok: true,
    staff,
    rule: getRule(courseId),
    audit,
    log: staff ? listAuditLog(courseId) : [],
  })
})

export const POST = withRoute(async (req: Request) => {
  const actor = await courseActor(req, 'content.read')
  const body = await readJson(req, bodySchema)
  requireCourseStanding(actor, body.courseId)
  const staff = isCourseStaff(actor, body.courseId)
  const who = { id: actor.actorId, role: staff ? 'publisher' : actor.role }
  const fail = (error: { code: string }) =>
    Response.json(
      { ok: false, error: error.code, detail: error },
      { status: STATUS[error.code] ?? 400 },
    )
  if (body.action === 'run') {
    const res = runAudit(body.courseId, who)
    return res.ok ? Response.json({ ok: true, audit: res.audit }) : fail(res.error)
  }
  if (!staff) {
    throw new ApiError(
      403,
      'Only course staff may set the completion rule',
      undefined,
      'staff_only',
    )
  }
  const res = setCompletionRule(
    body.courseId,
    {
      minLessonCompletion: body.minLessonCompletion,
      requireFinalExam: body.requireFinalExam,
      examPassScore: body.examPassScore,
      requireProjects: body.requireProjects,
    },
    who,
  )
  return res.ok ? Response.json({ ok: true, rule: res.rule }) : fail(res.error)
})
