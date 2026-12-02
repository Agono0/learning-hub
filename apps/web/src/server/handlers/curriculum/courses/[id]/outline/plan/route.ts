/**
 * GET /api/curriculum/courses/:id/outline/plan?minutesPerWeek=120&start=2026-01-04
 *
 * The study plan as an iCalendar feed: one event per lesson, on its week. `start` is required and
 * must be a real date, because nothing here reads the clock - a plan that silently assumed today
 * would land on the wrong weeks for anyone reading it tomorrow. Identity comes from the session.
 */
import { z } from 'zod'
import { getCourseOverview } from '@learning-hub/db'
import {
  allocateStudyMinutes,
  buildCourseOutline,
  studyPlanToIcs,
} from '@learning-hub/core/courses'
import { ApiError, withRoute } from '@/lib/api'
import { notFound, routeId, type IdContext } from '../../../../_shared'
import { requirePrincipal } from '@/lib/auth'

const querySchema = z.object({
  minutesPerWeek: z.coerce.number().int().min(0).max(10_000),
  start: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'start must be YYYY-MM-DD'),
})

export const GET = withRoute(async (req: Request, ctx: IdContext) => {
  requirePrincipal(req)
  const id = await routeId(ctx)
  const overview = id ? getCourseOverview(id) : null
  if (!overview) return notFound('course')

  const url = new URL(req.url)
  const parsed = querySchema.safeParse({
    minutesPerWeek: url.searchParams.get('minutesPerWeek') ?? '',
    start: url.searchParams.get('start') ?? '',
  })
  if (!parsed.success) {
    throw new ApiError(400, parsed.error.issues[0]?.message ?? 'Invalid query')
  }

  const outline = buildCourseOutline({
    title: overview.course.title,
    modules: overview.modules.map((module) => ({
      id: module.id,
      title: module.title,
      lessons: module.lessons.map((lesson) => ({
        id: lesson.id,
        title: lesson.title,
        type: lesson.type,
        objective: lesson.objective,
        estMinutes: lesson.estMinutes,
        exercises: lesson.exercises,
        locked: lesson.locked,
        status: lesson.status,
      })),
    })),
  })
  const plan = allocateStudyMinutes(outline, parsed.data.minutesPerWeek)
  const ics = studyPlanToIcs(plan, {
    startDate: parsed.data.start,
    courseTitle: overview.course.title,
  })
  return new Response(ics, {
    headers: {
      'content-type': 'text/calendar; charset=utf-8',
      'content-disposition': `attachment; filename="course-${overview.course.id}-plan.ics"`,
    },
  })
})
