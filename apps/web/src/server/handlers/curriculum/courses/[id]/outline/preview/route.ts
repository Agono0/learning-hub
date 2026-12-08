/**
 * POST /api/curriculum/courses/:id/outline/preview
 *
 * Reads a syllabus written in the exported Markdown format and says what it would change about
 * this course: the parsed outline, the lines it could not read, and a diff against the course as
 * it stands. It writes nothing - there is no apply step here, and the response says so - so an
 * author can paste an edited syllabus and read the consequences before anything is committed.
 *
 * Identity comes from the session through requirePrincipal; no learner or actor id is read from
 * the body.
 */
import { z } from 'zod'
import { getCourseOverview } from '@learning-hub/db/repos/learning'
import {
  buildCourseOutline,
  diffCourseOutlines,
  parseOutlineMarkdown,
} from '@learning-hub/core/courses'
import { readJson, withRoute } from '@/lib/api'
import { notFound, routeId, type IdContext } from '../../../../_shared'
import { classroomStaff } from '@/server/classroom'
import { writeScope } from '@/server/write-scope'

export const access = { public: false, scope: 'actor', capability: 'content.read' } as const

const bodySchema = z.object({
  markdown: z.string().min(1).max(200_000),
})

export const POST = withRoute(async (req: Request, ctx: IdContext) => {
  const id = await routeId(ctx)
  if (!id) return notFound('course')
  // Who may preview an outline against a course is that course's teaching roster, through `classroomStaff`:
  // the same predicate every course-scoped staff route already uses, so there is one answer to
  // "who teaches this course" rather than a second one written here. The route asked
  // `content.read` with no member door before this, so a member session was refused as an
  // owner-only route before the capability was read (#5163), and a rostered co-teacher was
  // refused the course they teach. `post` is the authoring power: a co-teacher holds it and an
  // assistant does not.
  const { actor } = await classroomStaff(req, id, 'post')
  const overview = getCourseOverview(writeScope(actor.principal), id, actor.actorId)
  if (!overview) return notFound('course')
  const { markdown } = await readJson(req, bodySchema)

  const current = buildCourseOutline({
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
  const parsed = parseOutlineMarkdown(markdown)
  const diff = diffCourseOutlines(
    current.modules.map((module) => ({
      title: module.title,
      lessons: module.lessons.map((lesson) => ({
        title: lesson.title,
        cardCount: lesson.cardCount,
        estMinutes: lesson.estMinutes,
      })),
    })),
    parsed.outline.modules,
  )

  return Response.json({ parsed: parsed.outline, findings: parsed.findings, diff, applies: false })
})
