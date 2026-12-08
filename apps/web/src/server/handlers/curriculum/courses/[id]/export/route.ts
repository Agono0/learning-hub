/**
 * GET /api/curriculum/courses/:id/export?format=json|yaml
 * Download the course as LHCF — to back it up, share it, or hand it to an AI
 * to improve (re-importing keeps progress because slugs are stable).
 */
import { stringify } from 'yaml'
import { slugify } from '@learning-hub/core/curriculum'
import { courseWorkspaceId, exportCurriculum } from '@learning-hub/db/repos/curriculum'
import { withRoute } from '@/lib/api'
import { notFound, routeId, type IdContext } from '../../../_shared'
import { classroomStaff } from '@/server/classroom'

export const access = { public: false, scope: 'actor', capability: 'content.read' } as const

export const GET = withRoute(async (req: Request, ctx: IdContext) => {
  const id = await routeId(ctx)
  if (!id) return notFound('course')
  // Who may export a course is that course's teaching roster, through `classroomStaff`:
  // the same predicate every course-scoped staff route already uses, so there is one answer to
  // "who teaches this course" rather than a second one written here. The route asked
  // `content.read` with no member door before this, so a member session was refused as an
  // owner-only route before the capability was read (#5163), and a rostered co-teacher was
  // refused the course they teach. `post` is the authoring power: a co-teacher holds it and an
  // assistant does not.
  await classroomStaff(req, id, 'post')
  const course = exportCurriculum({ workspaceId: courseWorkspaceId(id) }, id)
  if (!course) return notFound('course')
  const yaml = new URL(req.url).searchParams.get('format') === 'yaml'
  const body = yaml ? stringify(course, { lineWidth: 0 }) : JSON.stringify(course, null, 2) + '\n'
  const filename = `${slugify(course.slug || course.title)}.lhcf.${yaml ? 'yaml' : 'json'}`
  return new Response(body, {
    headers: {
      'content-type': yaml ? 'application/yaml; charset=utf-8' : 'application/json; charset=utf-8',
      'content-disposition': `attachment; filename="${filename}"`,
    },
  })
})
