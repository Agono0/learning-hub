/**
 * A lesson's discussion: reading the thread and the six things a person does in it (spec 20.9,
 * LMS-100 to LMS-103).
 *
 * GET  /api/curriculum/discussion?courseId=&lessonId=  the threads a viewer may read, plus the
 *      counts the panel needs. A teacher also gets the unanswered queue and the open reports.
 * POST /api/curriculum/discussion  one of: ask, answer, accept, edit, remove-own, report, appeal.
 *
 * Who may do what is decided here and in the rule modules, never by a field in the body:
 *   ask          an active enrolment on this course (LMS-100 rule 3). A teacher who is not enrolled
 *                cannot ask, because asking is the learner's action.
 *   answer       anyone in the course: an enrolled learner or one of its teachers (LMS-101).
 *   accept       the asker of that question or a teacher of that course (LMS-101 rule 2).
 *   edit         the author inside the rule module's window, or a teacher after it, marked.
 *   remove-own   the author, which leaves a line and no text (LMS-100 rule 8).
 *   report       anyone in the course; it goes to the course's teachers (LMS-103 rule 8).
 *   appeal       the removed item's author, once, inside fourteen days (LMS-103 rule 4).
 * The teacher check itself is `discussionViewer` (a live roster row for this course), and a removal
 * is refused by `remove()` against the same roster.
 */
import { z } from 'zod'
import {
  acceptAnswer,
  answerById,
  editAnswer,
  postAnswer,
  unansweredQuestions,
} from '@learning-hub/db/repos/discussion-answers'
import {
  appealRemoval,
  discussionOpenAppeals,
  discussionOpenReports,
  reportItem,
} from '@learning-hub/db/repos/discussion-moderation'
import {
  askQuestion,
  countCourseQuestions,
  editQuestion,
  questionById,
  readQuestions,
  removeOwnQuestion,
} from '@learning-hub/db/repos/discussion-questions'
import { courseShowsSearch } from '@learning-hub/db/repos/discussion-search'
import { REASONS } from '@learning-hub/core/discussion'
import { readJson, withRoute } from '@/lib/api'
import { requirePrincipal } from '@/lib/auth'
import { discussionViewer, inCourse } from '@/server/curriculum-discussion'

export const access = {
  public: false,
  scope: 'actor',
  capabilities: ['content.comment', 'content.read'],
} as const

const reason = z.enum(REASONS)

const bodySchema = z.discriminatedUnion('action', [
  z.object({
    action: z.literal('ask'),
    courseId: z.number().int().positive(),
    lessonId: z.number().int().positive(),
    blockId: z.string().trim().min(1).max(120).nullish(),
    body: z.string(),
    anonymous: z.boolean().optional().default(false),
  }),
  z.object({
    action: z.literal('answer'),
    courseId: z.number().int().positive(),
    questionId: z.string().min(1),
    body: z.string(),
  }),
  z.object({
    action: z.literal('accept'),
    courseId: z.number().int().positive(),
    questionId: z.string().min(1),
    answerId: z.string().min(1),
  }),
  z.object({
    action: z.literal('edit'),
    courseId: z.number().int().positive(),
    questionId: z.string().min(1).optional(),
    answerId: z.string().min(1).optional(),
    body: z.string(),
  }),
  z.object({
    action: z.literal('remove-own'),
    courseId: z.number().int().positive(),
    questionId: z.string().min(1),
  }),
  z.object({
    action: z.literal('report'),
    courseId: z.number().int().positive(),
    itemId: z.string().min(1),
    itemKind: z.enum(['question', 'answer']),
    reason: reason.nullish(),
  }),
  z.object({
    action: z.literal('appeal'),
    courseId: z.number().int().positive(),
    removalId: z.string().min(1),
  }),
])

const STATUS: Record<string, number> = {
  'not-enrolled': 403,
  'not-in-course': 403,
  'not-yours': 403,
  'no-power': 403,
  'unknown-lesson': 404,
  'unknown-question': 404,
  'not-found': 404,
  'wrong-course': 409,
  'already-reported': 409,
  'already-appealed': 409,
  'removed-question': 409,
  'window-closed': 409,
  'too-late': 409,
}

const fail = (code: string) =>
  Response.json({ ok: false, error: code }, { status: STATUS[code] ?? 400 })

/** The question's own course, so an item action cannot be pointed at another course's item. */
function courseOfQuestion(questionId: string): number | null {
  return questionById(questionId)?.courseId ?? null
}

export const GET = withRoute(async (req: Request) => {
  // `allowMember` is the member door (#5163): without it a member session is refused as an
  // owner-only route before `content.read` is read. The course check below is what decides, and it
  // was already here: `discussionViewer` resolves the caller's standing in this course and
  // `inCourse` refuses anyone outside it, so opening the door does not widen who may read.
  requirePrincipal(req, { capability: 'content.read', allowMember: true })
  const url = new URL(req.url)
  const rawCourse = url.searchParams.get('courseId')
  const courseId = Number(rawCourse)
  if (rawCourse === null || !Number.isInteger(courseId) || courseId <= 0) {
    return Response.json({ ok: false, error: 'pass courseId' }, { status: 400 })
  }
  const rawLesson = url.searchParams.get('lessonId')
  const lessonId = rawLesson === null ? undefined : Number(rawLesson)
  if (lessonId !== undefined && (!Number.isInteger(lessonId) || lessonId <= 0)) {
    return Response.json({ ok: false, error: 'bad lessonId' }, { status: 400 })
  }
  const viewer = await discussionViewer(req, courseId)
  if (!inCourse(viewer)) {
    return Response.json({ ok: false, error: 'not-in-course' }, { status: 403 })
  }
  return Response.json({
    ok: true,
    viewer: { actorId: viewer.actorId, teacher: viewer.teacher, enrolled: viewer.enrolled },
    questions: readQuestions({
      courseId,
      lessonId,
      viewer: viewer.viewer,
      viewerId: viewer.actorId,
    }),
    count: countCourseQuestions(courseId),
    showsSearch: courseShowsSearch(courseId),
    // A teacher's queue and inbox: the same rows the panel reads, filtered by the rule module.
    unanswered: viewer.teacher ? unansweredQuestions({ courseId }) : null,
    reports: viewer.teacher ? discussionOpenReports(courseId) : null,
    appeals: viewer.teacher
      ? discussionOpenAppeals(courseId).map((a) => ({
          id: a.id,
          removalId: a.removalId,
          askedAt: a.askedAt,
          state: a.state,
        }))
      : null,
  })
})

export const POST = withRoute(async (req: Request) => {
  requirePrincipal(req, { capability: 'content.comment' })
  const body = await readJson(req, bodySchema)
  const viewer = await discussionViewer(req, body.courseId)
  if (!inCourse(viewer)) return fail('not-in-course')

  switch (body.action) {
    case 'ask': {
      // Asking is the learner's action, so it needs an enrolment and not merely a place in the course.
      if (!viewer.enrolled) return fail('not-enrolled')
      const res = askQuestion({
        courseId: body.courseId,
        lessonId: body.lessonId,
        blockId: body.blockId ?? null,
        authorId: viewer.actorId,
        body: body.body,
        anonymous: body.anonymous,
        enrolled: true,
      })
      if (!res.ok) return fail(res.refused)
      return Response.json({ ok: true, questionId: res.question.id })
    }
    case 'answer': {
      if (courseOfQuestion(body.questionId) !== body.courseId) return fail('wrong-course')
      const res = postAnswer({
        questionId: body.questionId,
        authorId: viewer.actorId,
        body: body.body,
        // The label is the server's statement about its own roster, never a field in the request.
        teacher: viewer.teacher,
      })
      if (!res.ok) return fail(res.refused)
      return Response.json({ ok: true, answerId: res.answer.id })
    }
    case 'accept': {
      if (courseOfQuestion(body.questionId) !== body.courseId) return fail('wrong-course')
      const res = acceptAnswer({
        questionId: body.questionId,
        answerId: body.answerId,
        actorId: viewer.actorId,
        teacher: viewer.teacher,
      })
      if (!res.ok) return fail(res.refused)
      return Response.json({ ok: true, answerId: res.answerId })
    }
    case 'edit': {
      if (body.questionId === undefined && body.answerId === undefined) {
        return Response.json({ ok: false, error: 'pass questionId or answerId' }, { status: 400 })
      }
      const editor = viewer.teacher ? { kind: 'teacher' as const } : { kind: 'author' as const }
      if (body.questionId !== undefined) {
        if (courseOfQuestion(body.questionId) !== body.courseId) return fail('wrong-course')
        const res = editQuestion({ id: body.questionId, body: body.body, at: Date.now(), editor })
        if (!res.ok) return fail(res.refused)
        return Response.json({ ok: true })
      }
      const answer = answerById(body.answerId!)
      if (!answer || courseOfQuestion(answer.questionId) !== body.courseId)
        return fail('wrong-course')
      const res = editAnswer({ answerId: body.answerId!, body: body.body, at: Date.now(), editor })
      if (!res.ok) return fail(res.refused)
      return Response.json({ ok: true })
    }
    case 'remove-own': {
      if (courseOfQuestion(body.questionId) !== body.courseId) return fail('wrong-course')
      const res = removeOwnQuestion({
        id: body.questionId,
        authorId: viewer.actorId,
        at: Date.now(),
      })
      if (!res.ok) return fail(res.refused)
      return Response.json({ ok: true })
    }
    case 'report': {
      const res = reportItem({
        itemId: body.itemId,
        itemKind: body.itemKind,
        courseId: body.courseId,
        reporterId: viewer.actorId,
        reason: body.reason ?? null,
      })
      if (!res.ok) return fail(res.refused)
      return Response.json({ ok: true, to: res.to })
    }
    case 'appeal': {
      const res = appealRemoval({ removalId: body.removalId, appellantId: viewer.actorId })
      if (!res.ok) return fail(res.refused)
      return Response.json({ ok: true, state: res.appeal.state })
    }
  }
})
