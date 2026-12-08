/**
 * GET /api/curriculum/courses/:id/outline
 *
 * The course syllabus as one object: modules in order, lessons numbered across the whole course,
 * card and minute counts summed from the lessons, plus the structural checks an author would fix
 * next. `?format=markdown`, `html`, `csv` or `text` return the same outline as a downloadable file.
 *
 * Read-only. The caller's identity comes from the session (`requirePrincipal`); nothing here takes
 * a learner id from the request, and nothing here decides who may open a lesson — the overview's
 * own `locked` flags are passed straight through.
 */
import { getCourseOverview } from '@learning-hub/db/repos/learning'
import { latestPlacement } from '@learning-hub/db/repos/placement'
import {
  auditCourseOutline,
  buildCourseOutline,
  findingsToCsv,
  outlineToCsv,
  outlineToHtml,
  outlineToMarkdown,
  outlineToPlainText,
  summariseOutlineProgress,
  summariseOutlineStats,
} from '@learning-hub/core/courses'
import { withRoute } from '@/lib/api'
import { notFound, routeId, type IdContext } from '../../../_shared'
import { courseActor } from '@/server/curriculum-identity'
import { courseRoleOf } from '@/server/classroom'
import { writeScope } from '@/server/write-scope'

export const access = { public: false, scope: 'actor', capability: 'content.read' } as const

export const GET = withRoute(async (req: Request, ctx: IdContext) => {
  // `courseActor` is the member door (#5163); the capability is not course-scoped, so the course in
  // the path decides whether the caller is on it before the syllabus is built.
  const actor = await courseActor(req, 'content.read')
  const id = await routeId(ctx)
  if (id) courseRoleOf(actor, id)
  // The overview is per learner: its locked and certified flags are the caller's, not the course's.
  const overview = id ? getCourseOverview(writeScope(actor.principal), id, actor.actorId) : null
  if (!overview) return notFound('course')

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
  const findings = auditCourseOutline(outline)

  const format = new URL(req.url).searchParams.get('format')
  if (format === 'html') {
    return new Response(outlineToHtml(outline, findings), {
      headers: {
        'content-type': 'text/html; charset=utf-8',
        'content-disposition': `attachment; filename="course-${overview.course.id}-syllabus.html"`,
      },
    })
  }
  if (format === 'csv') {
    const csv = `${outlineToCsv(outline)}\r\n${findingsToCsv(findings)}`
    return new Response(csv, {
      headers: {
        'content-type': 'text/csv; charset=utf-8',
        'content-disposition': `attachment; filename="course-${overview.course.id}-outline.csv"`,
      },
    })
  }
  if (format === 'text') {
    return new Response(outlineToPlainText(outline, findings), {
      headers: {
        'content-type': 'text/plain; charset=utf-8',
        'content-disposition': `attachment; filename="course-${overview.course.id}-outline.txt"`,
      },
    })
  }
  if (format === 'markdown') {
    return new Response(outlineToMarkdown(outline, findings), {
      headers: {
        'content-type': 'text/markdown; charset=utf-8',
        'content-disposition': `attachment; filename="course-${overview.course.id}-outline.md"`,
      },
    })
  }
  // Where this learner was placed, so the plan can start there. The syllabus itself keeps course order.
  const placed = id ? latestPlacement(actor.actorId, id)?.placedUnit : null
  return Response.json({
    outline,
    placement: placed ? { placedModuleId: placed.id, title: placed.title } : null,
    findings,
    progress: summariseOutlineProgress(outline),
    stats: summariseOutlineStats(outline),
  })
})
