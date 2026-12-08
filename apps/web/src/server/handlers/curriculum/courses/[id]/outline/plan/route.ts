/**
 * GET /api/curriculum/courses/:id/outline/plan?minutesPerWeek=120&start=2026-01-04
 * GET /api/curriculum/courses/:id/outline/plan?minutesPerWeek=120&format=csv
 *
 * The study plan as an iCalendar feed: one event per lesson, on its week. With `format=csv` it is a
 * spreadsheet instead, one row per lesson, and needs no `start` because a spreadsheet has no dates. `start` is required and
 * must be a real date, because nothing here reads the clock - a plan that silently assumed today
 * would land on the wrong weeks for anyone reading it tomorrow. Identity comes from the session.
 */
import { z } from 'zod'
import { getCourseOverview } from '@learning-hub/db/repos/learning'
import { latestPlacement } from '@learning-hub/db/repos/placement'
import {
  allocateStudyMinutes,
  buildCourseOutline,
  placeOutline,
  studyPlanToCsv,
  studyPlanToIcs,
} from '@learning-hub/core/courses'
import { ApiError, withRoute } from '@/lib/api'
import { notFound, routeId, type IdContext } from '../../../../_shared'
import { courseActor } from '@/server/curriculum-identity'
import { courseRoleOf } from '@/server/classroom'
import { writeScope } from '@/server/write-scope'

export const access = { public: false, scope: 'actor', capability: 'content.read' } as const

const querySchema = z.object({
  minutesPerWeek: z.coerce.number().int().min(0).max(10_000),
  start: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'start must be YYYY-MM-DD'),
})
const csvQuerySchema = querySchema.pick({ minutesPerWeek: true })

export const GET = withRoute(async (req: Request, ctx: IdContext) => {
  // `courseActor` is the member door (#5163); the capability is not course-scoped, so the course in
  // the path decides whether the caller is on it before the plan is built.
  const actor = await courseActor(req, 'content.read')
  const id = await routeId(ctx)
  if (id) courseRoleOf(actor, id)
  const overview = id ? getCourseOverview(writeScope(actor.principal), id, actor.actorId) : null
  if (!overview) return notFound('course')

  // The plan spends the weeks from the unit the learner was placed at; no lesson is dropped or locked.
  const placedModuleId = latestPlacement(actor.actorId, overview.course.id)?.placedUnit?.id ?? null

  const url = new URL(req.url)
  if (url.searchParams.get('format') === 'csv') {
    const parsedCsv = csvQuerySchema.safeParse({
      minutesPerWeek: url.searchParams.get('minutesPerWeek') ?? '',
    })
    if (!parsedCsv.success) {
      throw new ApiError(400, parsedCsv.error.issues[0]?.message ?? 'Invalid query')
    }
    const csvOutline = buildCourseOutline({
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
    return new Response(
      studyPlanToCsv(
        allocateStudyMinutes(
          placeOutline(csvOutline, placedModuleId),
          parsedCsv.data.minutesPerWeek,
        ),
      ),
      {
        headers: {
          'content-type': 'text/csv; charset=utf-8',
          'content-disposition': `attachment; filename="course-${overview.course.id}-plan.csv"`,
        },
      },
    )
  }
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
  const plan = allocateStudyMinutes(
    placeOutline(outline, placedModuleId),
    parsed.data.minutesPerWeek,
  )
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
