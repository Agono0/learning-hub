/**
 * Gradebook categories, weights and periods (LMS-008). GET reads the course gradebook with its
 * total and history; POST replaces the categories, the periods, one item placement or the missing
 * grade rule. A weight change is recorded with who made it.
 */
import { z } from 'zod'
import { gradebookOf, setCategories, setItem, setMissingRule, setPeriods } from '@learning-hub/db'
import { withRoute } from '@/lib/api'
import { courseActor, readCourseJson } from '@/server/curriculum-identity'
import { readJson, withRoute } from '@/lib/api'
import { bindCourseActor } from '@/server/curriculum-identity'
import { requirePrincipal } from '@/lib/auth'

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
    actorId: z.string().trim().min(1),
  }),
  z.object({
    action: z.literal('periods'),
    courseId: id,
    periods: z.array(period),
    actorId: z.string().trim().min(1),
  }),
  z.object({
    action: z.literal('item'),
    courseId: id,
    assignmentId: id,
    categoryId: z.string().nullable().optional(),
    periodId: z.string().nullable().optional(),
    excluded: z.boolean().optional(),
    actorId: z.string().trim().min(1),
  }),
  z.object({
    action: z.literal('missing'),
    courseId: id,
    rule: z.enum(['skip', 'zero']),
    actorId: z.string().trim().min(1),
  }),
])

const STATUS: Record<string, number> = {
  not_found: 404,
  periods_overlap: 409,
  bad_rule: 400,
}

export const GET = withRoute(async (req: Request) => {
  await courseActor(req)
  requirePrincipal(req)
  const url = new URL(req.url)
  const raw = url.searchParams.get('courseId')
  if (raw === null) return Response.json({ ok: false, error: 'pass courseId' }, { status: 400 })
  const courseId = Number(raw)
  if (!Number.isInteger(courseId) || courseId <= 0) {
    return Response.json({ ok: false, error: 'pass courseId' }, { status: 400 })
  }
  return Response.json({ ok: true, ...gradebookOf(courseId) })
})

export const POST = withRoute(async (req: Request) => {
  const body = await readCourseJson(req, bodySchema)
  requirePrincipal(req)
  const body = await readJson(req, bodySchema)
  await bindCourseActor(req, body)
  const fail = (error: { code: string; detail?: string }) =>
    Response.json(
      { ok: false, error: error.code, detail: { ...error, code: error.code } },
      { status: STATUS[error.code] ?? 400 },
    )
  switch (body.action) {
    case 'categories': {
      const res = setCategories(body.courseId, body.categories, body.actorId)
      return res.ok ? Response.json({ ok: true, ...res.view }) : fail(res)
    }
    case 'periods': {
      const res = setPeriods(body.courseId, body.periods, body.actorId)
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
        body.actorId,
      )
      return res.ok ? Response.json({ ok: true, ...res.view }) : fail(res)
    }
    case 'missing': {
      const res = setMissingRule(body.courseId, body.rule, body.actorId)
      return res.ok ? Response.json({ ok: true, ...res.view }) : fail(res)
    }
  }
})
