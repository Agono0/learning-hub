/**
 * /api/curriculum/assignments: writing an assignment and what a learner may read (spec LMS-090).
 * Publishing needs a due date with its zone and a points maximum, and the refusal names both.
 *
 * Two readers, two queries, never one filter over the other: course staff read every assignment in
 * the course including their own drafts, and a learner reads published work of a course they are
 * enrolled in. A learner asking about a course they are not enrolled in is refused with
 * `not_enrolled` rather than served an empty list, and a published assignment id from somebody
 * else's course answers 404 exactly as a draft does.
 */
import { z } from 'zod'
import {
  createAssignment,
  getAssignment,
  deleteAssignment,
  getAssignmentForLearner,
  learnerEnrolledIn,
  listAssignments,
  listAssignmentsForLearner,
  publishAssignment,
  updateAssignment,
} from '@learning-hub/db/repos/assignments'
import { listLearnerCourses } from '@learning-hub/db/repos/enrollments'
import {
  countAssignmentSubmissions,
  listAssignmentSubmissions,
  extensionFor,
  grantExtension,
  latePolicyOf,
  markGradedVersion,
  reopenAssignment,
  setLatePolicy,
} from '@learning-hub/db/repos/submissions'
import {
  latePolicyLine,
  policyChangeAllowed,
  policyLockedStatement,
} from '@learning-hub/core/courses'
import { DEFAULT_LOCALE } from '@learning-hub/core/i18n'
import { ApiError, withRoute } from '@/lib/api'
import { courseActor, readCourseJson } from '@/server/curriculum-identity'
import { isCourseStaff } from '@/server/classroom'
import { requireCourseStanding } from '@/server/course-scope'

export const access = { public: false, scope: 'actor', capability: 'content.read' } as const

const id = z.number().int().positive()
const kind = z.enum(['text', 'file', 'files', 'project_stage'])

const bodySchema = z.discriminatedUnion('action', [
  z.object({
    action: z.literal('create'),
    courseId: id,
    title: z.string().trim().min(1).max(200),
    instructions: z.string().max(20_000).optional(),
    dueAt: z.number().int().optional(),
    zone: z.string().trim().min(1).max(60).optional(),
    pointsMax: z.number().int().optional(),
    submissionKind: kind.optional(),
    rubricId: z.string().trim().max(80).optional(),
    publish: z.boolean().optional(),
  }),
  z.object({
    action: z.literal('update'),
    id,
    title: z.string().trim().min(1).max(200).optional(),
    instructions: z.string().max(20_000).optional(),
    dueAt: z.number().int().nullable().optional(),
    zone: z.string().trim().min(1).max(60).nullable().optional(),
    pointsMax: z.number().int().nullable().optional(),
    submissionKind: kind.optional(),
    rubricId: z.string().trim().max(80).nullable().optional(),
  }),
  z.object({ action: z.literal('publish'), id }),
  z.object({ action: z.literal('delete'), id }),
  z.object({ action: z.literal('grade'), assignmentId: id, submissionId: id }),
  z.object({ action: z.literal('reopen'), assignmentId: id, reopenedBy: z.string().trim().min(1) }),
  z.object({
    action: z.literal('extension'),
    assignmentId: id,
    userId: z.string().trim().min(1),
    newDueAt: z.number().int(),
    grantedBy: z.string().trim().min(1),
  }),
  z.object({
    action: z.literal('latePolicy'),
    courseId: id,
    kind: z.enum(['none', 'deduct_per_day', 'cutoff', 'feedback_only']),
    deductionPerDay: z.number().int().min(0).optional(),
    cutoffAt: z.number().int().optional(),
    rounding: z.enum(['round', 'floor', 'ceil']).optional(),
  }),
])

const STATUS: Record<string, number> = {
  not_found: 404,
  unknown_course: 404,
  missing_fields: 400,
  bad_points: 400,
  bad_kind: 400,
  points_locked: 409,
  policy_locked: 409,
}

/**
 * The language the dates in a late-policy line are written for: the reader's, when the client says
 * which one, and the app's default locale otherwise. A date formatted in a fixed locale is a date
 * an Arabic reader cannot read.
 */
function readerLocale(req: Request, url: URL): string {
  const asked = url.searchParams.get('lang') ?? req.headers.get('accept-language')?.split(',')[0]
  return asked && asked.trim() !== '' ? asked : DEFAULT_LOCALE
}

/**
 * The learner's own desk: every course they are an active member of, with the work they can open.
 * Drafts are absent because the query is the learner query, not because anything is filtered here.
 */
function learnerWork(userId: string): {
  courseId: number
  title: string
  assignments: ReturnType<typeof listAssignmentsForLearner>
}[] {
  return listLearnerCourses(userId)
    .filter((course) => course.state === 'active')
    .map((course) => ({
      courseId: course.courseId,
      title: course.title,
      assignments: listAssignmentsForLearner(course.courseId, userId),
    }))
}

export const GET = withRoute(async (req: Request) => {
  const actor = await courseActor(req, 'content.read')
  const url = new URL(req.url)
  const one = url.searchParams.get('id')
  if (one !== null) {
    const numeric = Number(one)
    if (!Number.isInteger(numeric) || numeric <= 0) {
      return Response.json({ ok: false, error: 'pass id' }, { status: 400 })
    }
    // #7580: which view this is depends on the assignment's course, so the assignment is read
    // first and the staff question is asked about the course it names.
    const raw = getAssignment(numeric)
    if (!raw) return Response.json({ ok: false, error: 'not_found' }, { status: 404 })
    requireCourseStanding(actor, raw.courseId)
    const assignment = isCourseStaff(actor, raw.courseId)
      ? raw
      : getAssignmentForLearner(numeric, actor.actorId)
    if (!assignment) return Response.json({ ok: false, error: 'not_found' }, { status: 404 })
    const policy = latePolicyOf(assignment.courseId)
    const submissionCount = countAssignmentSubmissions(numeric)
    return Response.json({
      ok: true,
      assignment,
      latePolicy: {
        kind: policy.kind,
        line: latePolicyLine(policy, assignment.zone ?? 'UTC', readerLocale(req, url)),
        locked: !policyChangeAllowed(submissionCount),
        lockedStatement: policyLockedStatement(),
      },
      extension: extensionFor(numeric, 'default'),
    })
  }
  const submissionsFor = url.searchParams.get('submissionsFor')
  if (submissionsFor !== null) {
    // Every learner's submission for the assignment is staff-only: the caller must be staff of the
    // assignment's course (#7580, #2816), which is asked below once the assignment is read.
    const assignmentId = Number(submissionsFor)
    if (!Number.isInteger(assignmentId) || assignmentId <= 0) {
      return Response.json({ ok: false, error: 'pass submissionsFor' }, { status: 400 })
    }
    const assignment = getAssignment(assignmentId)
    if (!assignment) return Response.json({ ok: false, error: 'not_found' }, { status: 404 })
    requireCourseStanding(actor, assignment.courseId)
    // #7580: staff of THIS assignment's course, asked once the course is known.
    if (!isCourseStaff(actor, assignment.courseId)) {
      throw new ApiError(403, 'Only course staff can do that', undefined, 'not_staff')
    }
    const rows = listAssignmentSubmissions(assignmentId)
    const policy = latePolicyOf(assignment.courseId)
    return Response.json({
      ok: true,
      submissions: rows,
      gradedId: rows.find((row) => row.graded)?.id ?? null,
      latePolicy: {
        kind: policy.kind,
        line: latePolicyLine(policy, assignment.zone ?? 'UTC', readerLocale(req, url)),
        locked: !policyChangeAllowed(rows.length),
        lockedStatement: policyLockedStatement(),
      },
    })
  }
  // What the signed-in learner has to do, across the courses they are enrolled in. The role comes
  // back with it so the page renders the desk it is allowed to render instead of guessing.
  if (url.searchParams.get('mine') === '1') {
    return Response.json({ ok: true, role: actor.role, work: learnerWork(actor.actorId) })
  }
  const courseId = Number(url.searchParams.get('courseId'))
  if (!Number.isInteger(courseId) || courseId <= 0) {
    return Response.json({ ok: false, error: 'pass courseId' }, { status: 400 })
  }
  requireCourseStanding(actor, courseId)
  if (isCourseStaff(actor, courseId)) {
    return Response.json({ ok: true, role: 'publisher', assignments: listAssignments(courseId) })
  }
  if (!learnerEnrolledIn(courseId, actor.actorId)) {
    return Response.json({ ok: false, error: 'not_enrolled' }, { status: 403 })
  }
  return Response.json({
    ok: true,
    role: actor.role,
    assignments: listAssignmentsForLearner(courseId, actor.actorId),
  })
})

export const POST = withRoute(async (req: Request) => {
  // #7803: identity is settled on `content.read`, the capability the route's `access` already names,
  // and the course question below decides who may write. Asking `courses.staff` here refused a
  // teacher on the course's roster who does not hold the capability somewhere in the install,
  // before the course they teach was ever read.
  const body = await readCourseJson(req, bodySchema, 'content.read')
  const actor = await courseActor(req, 'content.read')
  // Every action names its target one way or another, and the target's course is what decides
  // whether the caller may touch it, so it is resolved before any repo is called: `create` and
  // `latePolicy` name the course, the rest name an assignment that carries one.
  const target =
    'courseId' in body
      ? body.courseId
      : 'id' in body
        ? getAssignment(body.id)?.courseId
        : getAssignment(body.assignmentId)?.courseId
  if (target !== undefined) {
    requireCourseStanding(actor, target)
    // #7803: every action in the switch below is teacher work on the course the target names -
    // create, update, publish, delete, grade, reopen, extension, latePolicy - so staff of THAT
    // course is the question, which is what the capability used to answer for every course at once.
    if (!isCourseStaff(actor, target)) {
      throw new ApiError(403, 'Only course staff can do that', undefined, 'not_staff')
    }
  }
  // #8272: `reopenedBy` and `grantedBy` are the verified caller, never a field - the same rule
  // `extensions` already makes for its own `grantedBy`. A body that names another account is refused
  // rather than quietly replaced, because the change log is what a later reader trusts.
  const namedBy =
    'reopenedBy' in body ? body.reopenedBy : 'grantedBy' in body ? body.grantedBy : undefined
  if (namedBy !== undefined && namedBy !== actor.actorId) {
    throw new ApiError(403, 'The caller is always you', undefined, 'actor_mismatch')
  }
  const now = Date.now()
  const fail = (error: { code: string }) =>
    Response.json(
      { ok: false, error: error.code, detail: error },
      { status: STATUS[error.code] ?? 400 },
    )
  switch (body.action) {
    case 'create': {
      const res = createAssignment(
        {
          courseId: body.courseId,
          title: body.title,
          instructions: body.instructions,
          dueAt: body.dueAt ?? null,
          zone: body.zone ?? null,
          pointsMax: body.pointsMax ?? null,
          submissionKind: body.submissionKind,
          rubricId: body.rubricId ?? null,
          state: body.publish ? 'published' : 'draft',
        },
        now,
      )
      return res.ok ? Response.json({ ok: true, id: res.id }) : fail(res.error)
    }
    case 'update': {
      const { action: _action, id: assignmentId, ...patch } = body
      const res = updateAssignment(assignmentId, patch, now)
      return res.ok ? Response.json({ ok: true }) : fail(res.error)
    }
    case 'publish': {
      const res = publishAssignment(body.id, now)
      return res.ok ? Response.json({ ok: true, publishedAt: now }) : fail(res.error)
    }
    case 'delete':
      return deleteAssignment(body.id) ? Response.json({ ok: true }) : fail({ code: 'not_found' })
    case 'grade': {
      const res = markGradedVersion(
        { assignmentId: body.assignmentId, submissionId: body.submissionId },
        now,
      )
      return res.ok ? Response.json({ ok: true, versionNo: res.versionNo }) : fail(res.error)
    }
    case 'reopen': {
      const res = reopenAssignment(body.assignmentId, actor.actorId, now)
      return res.ok ? Response.json({ ok: true, reopenedAt: now }) : fail(res.error)
    }
    case 'extension': {
      const res = grantExtension(
        {
          assignmentId: body.assignmentId,
          userId: body.userId,
          newDueAt: body.newDueAt,
          grantedBy: actor.actorId,
        },
        now,
      )
      return res.ok ? Response.json({ ok: true }) : fail(res.error)
    }
    case 'latePolicy': {
      const res = setLatePolicy(body.courseId, {
        kind: body.kind,
        deductionPerDay: body.deductionPerDay ?? null,
        cutoffAt: body.cutoffAt ?? null,
        rounding: body.rounding ?? 'round',
      })
      return res.ok ? Response.json({ ok: true }) : fail(res.error)
    }
  }
})
