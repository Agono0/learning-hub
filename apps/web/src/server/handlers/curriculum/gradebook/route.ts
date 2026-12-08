/**
 * Gradebook categories, weights and periods (LMS-008). GET reads the course gradebook with its
 * total and history; POST replaces the categories, the periods, one item placement or the missing
 * grade rule. A weight change is recorded with who made it.
 *
 * Who may do it is the course's teaching roster, through `classroomStaff`: the roster row decides the
 * role, and the power each action needs comes from `can` in `@learning-hub/core/teaching/roles`, so
 * the gradebook and the roster screen cannot disagree. The route named the install-level
 * `courses.staff` capability before this, which a rostered co-teacher does not hold, so the person the
 * course assigns to grade was refused it. A key is still held to `courses.staff` by that same helper,
 * so a key minted for another surface cannot read or rewrite a gradebook (#2816).
 */
import { z } from 'zod'
import {
  gradebookOf,
  setCategories,
  setItem,
  setMissingRule,
  setPeriods,
} from '@learning-hub/db/repos/gradebook'
import { ApiError, readJson, withRoute } from '@/lib/api'
import { requirePrincipal } from '@/lib/auth'
import { classroomStaff, readCourseId } from '@/server/classroom'
import { courseActor } from '@/server/curriculum-identity'

export const access = { public: false, scope: 'actor', capability: 'content.read' } as const

const id = z.number().int().positive()
const category = z.object({
  label: z.string().trim().min(1).max(80),
  weight: z.number().min(0).max(1000),
})
const period = z.object({
  label: z.string().trim().min(1).max(80),
  from: z.number().int().nonnegative(),
  to: z.number().int().positive(),
})

const bodySchema = z.discriminatedUnion('action', [
  z.object({
    action: z.literal('categories'),
    courseId: id,
    categories: z.array(category),
    actorId: z.string().trim().min(1).optional(),
  }),
  z.object({
    action: z.literal('periods'),
    courseId: id,
    periods: z.array(period),
    actorId: z.string().trim().min(1).optional(),
  }),
  z.object({
    action: z.literal('item'),
    courseId: id,
    assignmentId: id,
    categoryId: z.string().nullable().optional(),
    periodId: z.string().nullable().optional(),
    excluded: z.boolean().optional(),
    actorId: z.string().trim().min(1).optional(),
  }),
  z.object({
    action: z.literal('missing'),
    courseId: id,
    rule: z.enum(['skip', 'zero']),
    actorId: z.string().trim().min(1).optional(),
  }),
])

const STATUS: Record<string, number> = {
  not_found: 404,
  periods_overlap: 409,
  bad_rule: 400,
}

export const GET = withRoute(async (req: Request) => {
  await courseActor(req, 'content.read')
  const courseId = readCourseId(req)
  await classroomStaff(req, courseId, 'grade')
  return Response.json({ ok: true, ...gradebookOf(courseId) })
})

export const POST = withRoute(async (req: Request) => {
  // Identity first, then the body: the action decides which power the caller's role has to carry, and
  // an anonymous caller is refused for who it is rather than for the body it sent.
  requirePrincipal(req, { allowMember: true })
  const body = await readJson(req, bodySchema)
  // Categories, periods and the missing rule reshape the gradebook for everyone on the course, so
  // they ask for the owner's `settings` power. Placing one item is one row of grading work, which a
  // co-teacher does.
  const { actor } = await classroomStaff(
    req,
    body.courseId,
    body.action === 'item' ? 'grade' : 'settings',
  )
  // The author of a weight change is the verified account. A body that names someone else is refused
  // rather than rewritten, which is what `readCourseJson` did for this route.
  if (body.actorId !== undefined && body.actorId !== actor.actorId) {
    throw new ApiError(403, 'not your account', undefined, 'actor_mismatch')
  }
  const actorId = actor.actorId
  const fail = (error: { code: string; detail?: string }) =>
    Response.json(
      { ok: false, error: error.code, detail: { ...error, code: error.code } },
      { status: STATUS[error.code] ?? 400 },
    )
  switch (body.action) {
    case 'categories': {
      const res = setCategories(body.courseId, body.categories, actorId)
      return res.ok ? Response.json({ ok: true, ...res.view }) : fail(res)
    }
    case 'periods': {
      const res = setPeriods(body.courseId, body.periods, actorId)
      return res.ok ? Response.json({ ok: true, ...res.view }) : fail(res)
    }
    case 'item': {
      const res = setItem(
        body.courseId,
        {
          assignmentId: body.assignmentId,
          categoryId: body.categoryId,
          periodId: body.periodId,
          excluded: body.excluded,
        },
        actorId,
      )
      return res.ok ? Response.json({ ok: true, ...res.view }) : fail(res)
    }
    case 'missing': {
      const res = setMissingRule(body.courseId, body.rule, actorId)
      return res.ok ? Response.json({ ok: true, ...res.view }) : fail(res)
    }
  }
})
