/**
 * GET /api/curriculum/outlines/health
 *
 * Every course's outline, checked by the same rules a single course is checked by, ranked worst
 * first: which courses have no syllabus at all, which have modules with no lessons, which lessons
 * have no cards. Read-only and capped, so one call cannot walk an unbounded catalog.
 *
 * Identity comes from the session through requirePrincipal; nothing here reads a learner id.
 */
import { getCourseOverview, listCourses } from '@learning-hub/db/repos/learning'
import { buildCourseOutline, summariseOutlineHealth } from '@learning-hub/core/courses'
import { withRoute } from '@/lib/api'
import { requirePrincipal } from '@/lib/auth'
import { writeScope } from '@/server/write-scope'

export const access = { public: false, scope: 'actor', capability: 'content.read' } as const

const MAX_COURSES = 100

export const GET = withRoute(async (req: Request) => {
  const principal = requirePrincipal(req, { capability: 'content.read' })
  const courses = listCourses(writeScope(principal), principal.actorId).slice(0, MAX_COURSES)
  const inputs = []
  for (const course of courses) {
    const overview = getCourseOverview(writeScope(principal), course.id, principal.actorId)
    if (!overview) continue
    inputs.push({
      courseId: course.id,
      outline: buildCourseOutline({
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
      }),
    })
  }
  return Response.json({ health: summariseOutlineHealth(inputs), checked: inputs.length })
})
