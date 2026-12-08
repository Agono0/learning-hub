/**
 * Second marking, adjudication and the release of an assessment (LMS-153, LMS-154).
 * GET reads the moderation view for a submission or the release for an assessment; POST records a
 * mark, an adjudication, a release, a correction or a hold. Nothing here shows a held value. Both
 * directions refuse until the server can verify who is asking (see @/server/authority), because the
 * view carries marks, holds and moderation records. No release is scheduled: nothing runs one.
 */
import { z } from 'zod'
import {
  adjudicate,
  correctMark,
  clearHold,
  holdLearner,
  moderationView,
  recordMark,
  releaseNow,
  releaseView,
  secondMarkerView,
} from '@learning-hub/db/repos/moderation'
import { ApiError, withRoute } from '@/lib/api'
import { requireKeyHolds } from '@/lib/auth'
import { COURSE_STAFF_CAPABILITY, courseActor, readCourseJson } from '@/server/curriculum-identity'
import { isCourseStaff } from '@/server/classroom'
import { requireCourseStanding } from '@/server/course-scope'
import { callerRefusal } from '@/server/authority'
import { courseOfSubmission } from '@learning-hub/db/repos/submissions'
import { getAssignment } from '@learning-hub/db/repos/assignments'

export const access = { public: false, scope: 'actor', capability: 'content.read' } as const

const id = z.number().int().positive()

const bodySchema = z.discriminatedUnion('action', [
  z.object({
    action: z.literal('mark'),
    submissionId: id,
    markerId: z.string().trim().min(1),
    kind: z.enum(['first', 'second']),
    value: z.number().min(0),
    comments: z.string().max(2000).default(''),
  }),
  z.object({
    action: z.literal('adjudicate'),
    submissionId: id,
    adjudicatorId: z.string().trim().min(1),
    value: z.number().min(0),
    reason: z.string().trim().min(1).max(1000),
  }),
  z.object({
    action: z.literal('correct'),
    submissionId: id,
    newValue: z.number().min(0),
    reason: z.enum(['arithmetic_error', 'wrong_criterion', 'adjudication', 'other']),
    note: z.string().trim().min(1).max(1000),
    actorId: z.string().trim().min(1),
  }),
  z.object({ action: z.literal('release'), assignmentId: id }),
  z.object({
    action: z.literal('hold'),
    assignmentId: id,
    learnerId: z.string().trim().min(1),
    reason: z.string().trim().min(1).max(500),
  }),
  z.object({
    action: z.literal('clear-hold'),
    assignmentId: id,
    learnerId: z.string().trim().min(1),
  }),
])

const STATUS: Record<string, number> = {
  not_found: 404,
  self_marking: 403,
  no_scale: 409,
  blocked: 409,
  second_missing: 409,
  disagreement: 409,
  first_missing: 409,
  not_released: 409,
  reason_required: 400,
  note_required: 400,
  same_value: 400,
}

export const GET = withRoute(async (req: Request) => {
  const readRefusal = callerRefusal(req, 'Reading moderation')
  if (readRefusal) return readRefusal
  const url = new URL(req.url)
  const submission = url.searchParams.get('submissionId')
  const assignment = url.searchParams.get('assignmentId')
  // A moderation view is one course's marking (#8249): the row names the course and the caller has
  // to hold its staff seat. The POST below has resolved it this way since #7791; the read kept the
  // install-wide gate, so any verified caller read any submission's marks by walking ids.
  const actor = await courseActor(req, 'content.read')
  if (submission !== null) {
    const submissionId = Number(submission)
    if (!Number.isInteger(submissionId) || submissionId <= 0) {
      return Response.json({ ok: false, error: 'pass submissionId' }, { status: 400 })
    }
    const courseId = courseOfSubmission(submissionId)?.courseId ?? 0
    if (courseId === 0) return Response.json({ ok: false, error: 'not_found' }, { status: 404 })
    requireCourseStanding(actor, courseId)
    if (!isCourseStaff(actor, courseId)) {
      throw new ApiError(403, 'Only course staff can read that', undefined, 'staff_only')
    }
    const view = moderationView(submissionId)
    if (!view) return Response.json({ ok: false, error: 'no_scale' }, { status: 409 })
    return Response.json({ ok: true, ...view, secondView: secondMarkerView(submissionId) })
  }
  if (assignment !== null) {
    const assignmentId = Number(assignment)
    if (!Number.isInteger(assignmentId) || assignmentId <= 0) {
      return Response.json({ ok: false, error: 'pass assignmentId' }, { status: 400 })
    }
    const courseId = getAssignment(assignmentId)?.courseId ?? 0
    if (courseId === 0) return Response.json({ ok: false, error: 'not_found' }, { status: 404 })
    requireCourseStanding(actor, courseId)
    if (!isCourseStaff(actor, courseId)) {
      throw new ApiError(403, 'Only course staff can read that', undefined, 'staff_only')
    }
    return Response.json({ ok: true, ...releaseView(assignmentId) })
  }
  return Response.json({ ok: false, error: 'pass submissionId or assignmentId' }, { status: 400 })
})

export const POST = withRoute(async (req: Request) => {
  const actor = await courseActor(req, 'content.read')
  // A key is not a person on the roster: #7580 asks this route the course question, and a key
  // minted by a rostered teacher would inherit that role from its owner. `classroomStaff` has held a
  // key to this capability since it was written (server/classroom.ts); these routes ask it here too.
  requireKeyHolds(actor.principal, COURSE_STAFF_CAPABILITY)
  const body = await readCourseJson(req, bodySchema, 'content.read')
  // #7791: every action here changes a submission or an assignment, and each of those belongs to
  // exactly one course. The install-wide capability was the only gate, so any holder could mark,
  // adjudicate, correct, release or hold anything in the install. Ask the course the row names.
  const courseId =
    'submissionId' in body
      ? (courseOfSubmission(body.submissionId)?.courseId ?? 0)
      : (getAssignment(body.assignmentId)?.courseId ?? 0)
  if (courseId === 0) return Response.json({ ok: false, error: 'not_found' }, { status: 404 })
  requireCourseStanding(actor, courseId)
  if (!isCourseStaff(actor, courseId)) {
    throw new ApiError(403, 'Only course staff can do that', undefined, 'staff_only')
  }
  const fail = (error: { code: string; detail?: string; blockers?: string[] }) =>
    Response.json(
      { ok: false, error: error.code, detail: { ...error, code: error.code } },
      { status: STATUS[error.code] ?? 400 },
    )
  // #8272: the marker, the adjudicator and the corrector are the verified caller, never a field. A
  // body that names another account is refused rather than quietly replaced, which is the rule
  // `grading` and `marks` already make. This is not only attribution: `recordMark` refuses
  // self-marking by comparing the marker id, so a marker id taken from the body decides whether that
  // rule applies at all - a staff learner could mark their own work under a colleague's name.
  const named =
    'markerId' in body
      ? body.markerId
      : 'adjudicatorId' in body
        ? body.adjudicatorId
        : 'actorId' in body
          ? body.actorId
          : undefined
  if (named !== undefined && named !== actor.actorId) {
    throw new ApiError(403, 'The caller is always you', undefined, 'actor_mismatch')
  }
  switch (body.action) {
    case 'mark': {
      const res = recordMark(body.submissionId, {
        markerId: actor.actorId,
        kind: body.kind,
        value: body.value,
        comments: body.comments,
      })
      return res.ok ? Response.json({ ok: true, ...res.view }) : fail(res)
    }
    case 'adjudicate': {
      const res = adjudicate(body.submissionId, {
        adjudicatorId: actor.actorId,
        value: body.value,
        reason: body.reason,
      })
      return res.ok ? Response.json({ ok: true, ...res.view }) : fail(res)
    }
    case 'correct': {
      const res = correctMark(body.submissionId, {
        newValue: body.newValue,
        reason: body.reason,
        note: body.note,
        actorId: actor.actorId,
      })
      return res.ok ? Response.json({ ok: true, ...res.result }) : fail(res)
    }
    case 'release': {
      const res = releaseNow(body.assignmentId)
      return res.ok ? Response.json({ ok: true, ...res.view }) : fail(res)
    }
    case 'hold': {
      const res = holdLearner(body.assignmentId, { learnerId: body.learnerId, reason: body.reason })
      return res.ok ? Response.json({ ok: true, ...res.view }) : fail(res)
    }
    case 'clear-hold': {
      const res = clearHold(body.assignmentId, body.learnerId)
      return Response.json({ ok: true, ...res.view })
    }
  }
})
