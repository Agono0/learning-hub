/**
 * Retiring, copying and skipping (LMS-176 to LMS-179). GET reads one course's lifecycle or a track
 * with its markers and the learner's skips; POST retires, un-retires, copies or records a skip.
 * DELETE is the one delete path (LMS-183): it refuses a course with records and names the reason.
 */
import { z } from 'zod'
import { announceRetirement } from '@learning-hub/db/repos/announcements'
import {
  cancelNoticesFor,
  courseLanguage,
  courseState,
  courseRecords,
  setCourseLanguage,
  trackLanguages,
  changeSlug,
  copyCourse,
  discoverableCourses,
  importTargetFor,
  learnerRetirement,
  teacherCourseList,
  lifecycleOf,
  retireCourse,
  skipCourse,
  trackCourses,
  trackSummary,
  trackWorkspaceId,
  unretireCourse,
} from '@learning-hub/db/repos/lifecycle'
import {
  NO_COURSE_OPERATIONS,
  languageState,
  teacherGroups,
  trackLanguageLine,
} from '@learning-hub/core/courses'
import { ApiError, withRoute } from '@/lib/api'
import { isCourseStaff, isCourseStaffForAnyCourse } from '@/server/classroom'
import { courseActor, readCourseJson } from '@/server/curriculum-identity'
import { requireCourseStanding } from '@/server/course-scope'
import { writeScope } from '@/server/write-scope'
import { callerRefusal } from '@/server/authority'
import { courseDeleteResponse } from '@/server/course-delete'

/** Access declaration (PRM-080): a workspace route, denied by default. */
export const access = { public: false, scope: 'actor', capability: 'content.read' } as const

const bodySchema = z.discriminatedUnion('action', [
  z.object({
    action: z.literal('retire'),
    courseId: z.number().int().positive(),
    reason: z.string().max(500),
    note: z.string().max(500).optional(),
    /**
     * #8281: the change log's label for who retired it, and it comes from the request. The ruling is
     * that the row must store the verified actor id and the name must be resolved where the list
     * renders, and this is held as it is because the identity model has no name for an actor outside a
     * workspace: `actor_id` is a column on `workspace_members`, the only `display_name` is that row's,
     * and an install-level course carries a null workspace, so there is nothing to resolve an id
     * against. Writing the id here would replace a label a caller can choose with an id nobody can
     * turn into a name. See #8281 - the fix is the model, not this field.
     */
    by: z.string().trim().min(1),
  }),
  z.object({
    action: z.literal('unretire'),
    courseId: z.number().int().positive(),
    /** Who brought it back, for the change log (LMS-167). */
    by: z.string().trim().min(1).optional(),
  }),
  z.object({
    action: z.literal('copy'),
    courseId: z.number().int().positive(),
    by: z.string().trim().min(1),
  }),
  z.object({
    action: z.literal('slug'),
    courseId: z.number().int().positive(),
    slug: z.string().max(200),
  }),
  z.object({
    action: z.literal('notices'),
    courseId: z.number().int().positive(),
  }),
  z.object({
    action: z.literal('language'),
    courseId: z.number().int().positive(),
    language: z.string().max(35),
  }),
  z.object({
    action: z.literal('skip'),
    trackId: z.number().int().positive(),
    courseId: z.number().int().positive(),
    userId: z.string().trim().min(1),
  }),
])

/**
 * The learner a read or a write is about. A request may name itself; naming somebody else needs course
 * staff. There is no default id: an unnamed learner is the caller, never a magic string. Shared by the
 * GET and the `skip` write, because a skip is a learner's own record in exactly the way a read is.
 */
function learnerIdFor(
  actor: Awaited<ReturnType<typeof courseActor>>,
  requested: string | null,
): string {
  const asked = requested?.trim() ?? ''
  if (asked === '' || asked === actor.actorId) return actor.actorId
  // Install-level staff, and install-level on purpose (#7580). This names a learner and no course - the
  // same learner's record across every course they are on - so there is no course to scope it to. A
  // course-scoped version would be a request that names the course as well.
  if (!isCourseStaffForAnyCourse(actor)) {
    throw new ApiError(403, 'not your account', undefined, 'actor_mismatch')
  }
  return asked
}

const STATUS: Record<string, number> = {
  not_found: 404,
  slug_taken: 409,
  already_retired: 409,
  not_retired: 409,
  reason_required: 400,
  course_has_records: 409,
  course_has_dependents: 409,
  invalid_language: 400,
  note_too_long: 400,
}

export const GET = withRoute(async (req: Request) => {
  // The panel that calls this is signed in, and the reads below name courses and their counts,
  // so identity comes first; the management-only reads keep their own refusal on top.
  const params = new URL(req.url).searchParams
  // Every branch of this read sits behind a principal, the learner ones included: without this a
  // caller with no credential could name any learner and read their extension and certificate
  // state. `learnerIdFor` is the other half: naming somebody else is a staff read.
  const actor = await courseActor(req, 'content.read')
  // The management reads (limits, the workspace list with learner counts, a course's record counts)
  // belong to the same privileged surface as the changes, so they refuse the same way.
  const managementRead =
    params.get('limits') === '1' || params.get('workspace') === '1' || params.get('records') === '1'
  if (managementRead) {
    const readRefusal = callerRefusal(req)
    if (readRefusal) return readRefusal
  }
  if (params.get('limits') === '1') {
    return Response.json({ ok: true, operations: NO_COURSE_OPERATIONS, bulk: false })
  }
  const slug = params.get('slug')
  if (slug !== null) {
    // #8266: a slug is unique inside its workspace, so the import target is resolved there. Asked
    // install-wide, this answered with a course in another workspace - the wrong answer, not a leak
    // on top of a right one.
    return Response.json({ ok: true, importTarget: importTargetFor(slug, writeScope(actor.principal)) })
  }
  const trackId = Number(params.get('trackId'))
  if (Number.isInteger(trackId) && trackId > 0) {
    // A track belongs to a workspace the way a course does (#7089): another named workspace's track
    // is not this caller's to read, and it answers the same not_found as a track that is not there.
    const trackOwner = trackWorkspaceId(trackId)
    if (trackOwner !== null && trackOwner !== writeScope(actor.principal).workspaceId) {
      return Response.json({ ok: false, error: 'not_found' }, { status: 404 })
    }
    const userId = learnerIdFor(actor, params.get('userId'))
    return Response.json({
      ok: true,
      courses: trackCourses(trackId, userId),
      summary: trackSummary(trackId, userId, []),
      languages: trackLanguages(trackId),
      languageLine: trackLanguageLine(trackLanguages(trackId)),
    })
  }
  if (params.get('workspace') === '1') {
    // #8259: `teacherCourseList` has taken a scope since the curriculum tenancy step, and this call
    // passed none - `requireContentScope` refuses undefined, so the teacher's course list threw and
    // the panel that reads it had nothing to show. The list is the courses of the workspace the
    // caller works in, which is the same scope every other read on this route resolves.
    const rows = teacherCourseList(writeScope(actor.principal))
    const groups = teacherGroups(rows)
    return Response.json({
      ok: true,
      rows,
      counts: groups.counts,
      refreshedAt: Date.now(),
    })
  }
  const courseId = Number(params.get('courseId'))
  if (Number.isInteger(courseId) && courseId > 0) requireCourseStanding(actor, courseId)
  if (Number.isInteger(courseId) && courseId > 0 && params.get('records') === '1') {
    return Response.json({ ok: true, records: courseRecords(courseId) })
  }
  if (Number.isInteger(courseId) && courseId > 0) {
    const lifecycle = lifecycleOf(courseId)
    if (!lifecycle) return Response.json({ ok: false, error: 'not_found' }, { status: 404 })
    const requested = params.get('userId')
    const userId = learnerIdFor(actor, requested)
    const base = {
      ok: true,
      lifecycle,
      language: courseLanguage(courseId),
      languageState: languageState(courseLanguage(courseId)),
      state: courseState(courseId),
    }
    // `learner` stays absent unless the request named one, as it was before this guard.
    if (requested === null) return Response.json(base)
    return Response.json({ ...base, learner: learnerRetirement(courseId, userId) })
  }
  // `null` is not a scope - `requireContentScope` refuses it - so this branch answered 500 instead of
  // the catalogue. The caller's own scope is what it meant, resolved the way this family already
  // resolves it for the catalogue it lists (see listEnrolableCourses in the enrolments route).
  return Response.json({
    ok: true,
    discovery: discoverableCourses(writeScope(actor.principal)),
  })
})

export const POST = withRoute(async (req: Request) => {
  const body = await readCourseJson(req, bodySchema, 'content.read')
  const refusal = callerRefusal(req)
  if (refusal) return refusal
  requireCourseStanding(await courseActor(req, 'content.read'), body.courseId)
  const fail = (error: { code: string; detail?: string }) =>
    Response.json(
      { ok: false, error: error.code, detail: { ...error, code: error.code } },
      { status: STATUS[error.code] ?? 400 },
    )
  switch (body.action) {
    case 'retire': {
      const res = retireCourse(body.courseId, {
        reason: body.reason,
        note: body.note,
        by: body.by,
      })
      if (!res.ok) return fail(res)
      // LMS-195: the learners hear about it where they hear everything else about the course. The
      // notice is built from this retirement, and a course nobody is enrolled in sends nothing.
      const notice = announceRetirement(body.courseId, body.by)
      return Response.json({
        ...res,
        ok: true,
        notice: notice.ok ? { announced: notice.announcement !== null } : { announced: false },
      })
    }
    case 'unretire': {
      const res = unretireCourse(body.courseId, undefined, body.by)
      return res.ok ? Response.json({ ...res, ok: true }) : fail(res)
    }
    case 'copy': {
      // #8259: the copy is the caller's own and lands in the workspace they work in. This passed
      // `{ workspaceId: null }` with a comment saying courses had no workspace column yet, which was
      // stale: `copyCourse` refuses a source whose workspace is not the scope's, so copying any course
      // that belongs to a workspace answered `not_found`, and a copy of an install-level course was
      // created at install level even when the caller worked in a workspace.
      const copier = await courseActor(req, 'content.read')
      const res = copyCourse(writeScope(copier.principal), body.courseId, {
        by: body.by,
        actorId: copier.actorId,
      })
      return 'ok' in res && res.ok ? Response.json({ ...res, ok: true }) : fail(res as never)
    }
    case 'slug': {
      const res = changeSlug(body.courseId, body.slug)
      return res.ok ? Response.json({ ...res, ok: true }) : fail(res)
    }
    case 'language': {
      const res = setCourseLanguage(body.courseId, body.language)
      return res.ok
        ? Response.json({ ...res, ok: true, state: languageState(res.language) })
        : fail(res as never)
    }
    case 'notices': {
      const res = cancelNoticesFor(body.courseId)
      return Response.json({ ...res, ok: true })
    }
    case 'skip': {
      // #8259: a skip is the learner's own record, so the body's `userId` is a target and not an
      // actor. It went to `skipCourse` unchecked, so any caller with standing on the course could
      // record a skip on another learner's track - the write half of the rule the GET's
      // `learnerIdFor` has always made for the read half.
      const res = skipCourse({
        trackId: body.trackId,
        courseId: body.courseId,
        userId: learnerIdFor(await courseActor(req, 'content.read'), body.userId),
      })
      return res.ok ? Response.json({ ok: true }) : fail(res)
    }
  }
})

/**
 * The one delete path (LMS-183). It takes a single course id, refuses when the course has a
 * certificate, a submission or an exam attempt, and names every reason in the refusal.
 */
export const DELETE = withRoute(async (req: Request) => {
  const courseId = Number(new URL(req.url).searchParams.get('courseId') ?? Number.NaN)
  // #7784: this path had no gate of its own, so `courseDeleteResponse`'s `callerRefusal` - which
  // asks only for the install-wide capability - was the whole of it. Ask the course first; a
  // courseId that names nothing still reaches the shared 400 below.
  const actor = await courseActor(req, 'content.read')
  if (Number.isInteger(courseId) && courseId > 0) {
    requireCourseStanding(actor, courseId)
    if (!isCourseStaff(actor, courseId)) {
      throw new ApiError(403, 'Only course staff can do that', undefined, 'staff_only')
    }
  }
  return courseDeleteResponse(req, courseId)
})
