/**
 * Searching one course's discussion (spec 20.9, LMS-102).
 *
 * GET /api/curriculum/discussion/search?courseId=&q= answers from the FTS index migration 710 keeps,
 * and the rule module decides what a result looks like: the lesson, the question, whether it has an
 * accepted answer and the first two hundred characters of that answer. A course with fewer than ten
 * questions answers `showsSearch: false`, because the panel shows the list instead of a search box.
 *
 * Only someone in the course may search it: search never crosses into another course, and neither
 * does the read that feeds it.
 */
import { countCourseQuestions } from '@learning-hub/db/repos/discussion-questions'
import { courseShowsSearch, searchDiscussion } from '@learning-hub/db/repos/discussion-search'
import { withRoute } from '@/lib/api'
import { requirePrincipal } from '@/lib/auth'
import { discussionViewer, inCourse } from '@/server/curriculum-discussion'

export const access = { public: false, scope: 'actor', capability: 'content.read' } as const

export const GET = withRoute(async (req: Request) => {
  // `allowMember` is the member door (#5163): without it a member session is refused as an
  // owner-only route before `content.read` is read. The course check below is what decides, and it
  // was already here: `discussionViewer` resolves the caller's standing in this course and
  // `inCourse` refuses anyone outside it, so opening the door does not widen who may read.
  requirePrincipal(req, { capability: 'content.read', allowMember: true })
  const url = new URL(req.url)
  const raw = url.searchParams.get('courseId')
  const courseId = Number(raw)
  if (raw === null || !Number.isInteger(courseId) || courseId <= 0) {
    return Response.json({ ok: false, error: 'pass courseId' }, { status: 400 })
  }
  const viewer = await discussionViewer(req, courseId)
  if (!inCourse(viewer)) {
    return Response.json({ ok: false, error: 'not-in-course' }, { status: 403 })
  }
  const result = searchDiscussion({ courseId, query: url.searchParams.get('q') ?? '' })
  return Response.json({
    ok: true,
    mode: result.mode,
    hits: result.hits,
    count: countCourseQuestions(courseId),
    showsSearch: courseShowsSearch(courseId),
  })
})
