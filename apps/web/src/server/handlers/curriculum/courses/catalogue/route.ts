/**
 * GET /api/curriculum/courses/catalogue?level=&language=&hours=
 *
 * The catalogue (spec 20 LMS-140): the courses filtered on stored fields, in course order, with the
 * order stated and an empty result that names the filter which emptied it. The rules live in
 * `@learning-hub/core/course-path`; this handler only maps the rows it was given.
 *
 * Identity comes from the session through requirePrincipal. The filters are reflected in the URL by the
 * page, and neither the URL nor this response carries a learner identifier: the order is the same for
 * everyone, and a learner's own progress never reorders the catalogue for anyone else.
 */
import { listCourses } from '@learning-hub/db/repos/learning'
import {
  COURSE_LEVELS,
  HOURS_BANDS,
  filterCatalogue,
  languagesIn,
  parseCatalogueQuery,
  type CatalogueCourse,
} from '@learning-hub/core/course-path'
import { withRoute } from '@/lib/api'
import { requirePrincipal } from '@/lib/auth'
import { writeScope } from '@/server/write-scope'

export const access = { public: false, scope: 'actor', capability: 'content.read' } as const

export const GET = withRoute(async (req: Request) => {
  // `allowMember` is the member door (#5163): without it a member session is refused as an
  // owner-only route before `content.read` is read. A catalogue names no course - it lists every
  // course the install holds, and the response carries no learner identifier - so there is no
  // course role to resolve here, and the door is the whole change.
  const principal = requirePrincipal(req, { capability: 'content.read', allowMember: true })
  const url = new URL(req.url)
  const filters = parseCatalogueQuery(url.search)

  const courses: CatalogueCourse[] = listCourses(writeScope(principal), principal.actorId).map(
    (course) => ({
      id: course.id,
      slug: course.slug ?? '',
      title: course.title,
      level: (course.level as CatalogueCourse['level']) ?? null,
      language: course.language,
      estHours: course.estHours,
      // Tracks have no order column; the track's id is the order they were created in.
      trackOrder: course.track.id,
      order: 0,
    }),
  )

  const result = filterCatalogue(courses, filters)
  return Response.json({
    ...result,
    levels: COURSE_LEVELS,
    bands: HOURS_BANDS,
    languages: languagesIn(courses),
  })
})
