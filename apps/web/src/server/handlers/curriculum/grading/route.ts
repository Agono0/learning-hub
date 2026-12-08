/**
 * /api/curriculum/grading: feedback, grade changes and the gradebook export (spec LMS-095 to
 * LMS-097). A learner reads released feedback only; a regrade keeps the earlier total and needs a
 * reason and a teacher role checked here; the export is CSV with the fixed columns and carries no
 * submission text, files or notes.
 *
 * The teacher actions - drafting feedback, releasing it, a regrade with a reason and the gradebook
 * export - decide by the course's teaching roster, through `classroomStaff`: the roster row gives the
 * role and `can(role, power)` decides, so a rostered co-teacher drafts, releases and regrades while an
 * assistant drafts only. The route asked for the install-level `courses.staff` capability before this,
 * which neither of them holds. A key is still held to `courses.staff` by that same helper, so a key
 * minted for another surface cannot act as its owner here (#2816).
 *
 * `request` and `read` are the learner's own two actions, and they are checked against the learner the
 * submission belongs to: `learnerOfSubmission` answers a submission id with its learner, so the person
 * the mark is about asks for the regrade and marks the feedback read, and everybody else is refused.
 * They asked the install-wide `courses.staff` capability before this, which refused the learner the
 * action exists for and admitted any staff member to any learner's request state (#7803).
 */
import { z } from 'zod'
import {
  changeNotice,
  certificateUnaffected,
  csvFor,
  csvHeader,
  totalFromPicks,
  type GradingRole,
} from '@learning-hub/core/grading'
import {
  changesOf,
  feedbackOf,
  gradebookRows,
  markFeedbackRead,
  recordExport,
  regrade,
  regradeRequestOf,
  releasedFeedbackOf,
  releaseFeedback,
  requestRegrade,
  saveFeedback,
} from '@learning-hub/db/repos/grading'
import { courseOfSubmission, learnerOfSubmission } from '@learning-hub/db/repos/submissions'
import { ApiError, readJson, withRoute } from '@/lib/api'
import { requirePrincipal } from '@/lib/auth'
import { classroomStaff } from '@/server/classroom'
import { courseActor } from '@/server/curriculum-identity'

export const access = {
  public: false,
  scope: 'actor',
  capabilities: ['content.read', 'courses.staff'],
} as const

/** This app is single-user: the learner is the local account and the teacher is the operator. */
const id = z.number().int().positive()
const pick = z.object({
  criterionId: z.string().trim().min(1).max(80),
  level: z.string().trim().min(1).max(40),
  points: z.number().int().min(0),
})
const note = z.object({ criterionId: z.string().trim().min(1).max(80), note: z.string().max(2000) })

const bodySchema = z.discriminatedUnion('action', [
  z.object({
    action: z.literal('draft'),
    submissionId: id,
    picks: z.array(pick).min(1),
    notes: z.array(note),
    overallNote: z.string().max(2000),
  }),
  z.object({
    action: z.literal('release'),
    submissionId: id,
    releasedBy: z.string().trim().min(1).optional(),
  }),
  z.object({
    action: z.literal('regrade'),
    submissionId: id,
    newTotal: z.number().int().min(0),
    reason: z.string().trim().min(1).max(500),
    // The acting person and their role are the verified caller's, never the body's: the role is
    // derived from the caller's capabilities one line below, the way `release` already does it. The
    // field stays accepted so a body that names someone else is refused rather than silently
    // attributed to the caller, and the grader screen sends neither field at all.
    actorId: z.string().trim().min(1).optional(),
  }),
  z.object({ action: z.literal('request'), submissionId: id, note: z.string().max(1000) }),
  z.object({ action: z.literal('read'), submissionId: id }),
  z.object({ action: z.literal('export'), courseId: id, actorId: z.string().trim().min(1) }),
])

const STATUS: Record<string, number> = {
  not_found: 404,
  orphan_note: 400,
  note_too_long: 400,
  no_picks: 400,
  released: 409,
  reason_required: 400,
  not_a_teacher: 403,
  bad_total: 400,
  already_requested: 409,
  too_many_rows: 409,
}

export const GET = withRoute(async (req: Request) => {
  // Identity first, before the parameter. The roster to ask is the course the submission is on.
  await courseActor(req, 'content.read')
  const url = new URL(req.url)
  const raw = url.searchParams.get('submissionId')
  if (raw === null) return Response.json({ ok: false, error: 'pass submissionId' }, { status: 400 })
  const submissionId = Number(raw)
  if (!Number.isInteger(submissionId) || submissionId <= 0) {
    return Response.json({ ok: false, error: 'pass submissionId' }, { status: 400 })
  }
  const where = courseOfSubmission(submissionId)
  if (!where) return Response.json({ ok: false, error: 'not_found' }, { status: 404 })
  // Draft feedback is the teacher's view of the submission, which is `draft-grade` work.
  await classroomStaff(req, where.courseId, 'draft-grade')
  const released = releasedFeedbackOf(submissionId)
  return Response.json({
    ok: true,
    feedback: released,
    draft: released ? null : feedbackOf(submissionId),
    changes: changesOf(submissionId).map((change) => ({
      ...change,
      notice: changeNotice(change),
    })),
    request: regradeRequestOf(submissionId),
    certificateNote: certificateUnaffected(false),
  })
})

export const POST = withRoute(async (req: Request) => {
  // The verified identity a regrade records, captured where `actor` is in scope. The switch below
  // cannot see `actor`, and reading the fields back off the parsed body lost the narrowing that made
  // them strings, which is the type error this replaces.
  let regradeIdentity: { actorId: string; role: GradingRole } | undefined
  // Identity first, then the body: the action decides which power the caller's role has to carry.
  requirePrincipal(req, { allowMember: true })
  const body = await readJson(req, bodySchema)
  if (body.action === 'request' || body.action === 'read') {
    // #7803: the learner's own two actions, checked against the submission's learner. They asked the
    // install-wide `courses.staff` capability, which refused the learner the action exists for and
    // admitted any staff member to any learner's request state. The lookup the note above said was
    // missing is `learnerOfSubmission`, added with this change.
    const actor = await courseActor(req, 'content.read')
    const learnerId = learnerOfSubmission(body.submissionId)
    if (learnerId === null) return Response.json({ ok: false, error: 'not_found' }, { status: 404 })
    if (learnerId !== actor.actorId) {
      throw new ApiError(
        403,
        'Only the learner this work belongs to may do that',
        undefined,
        'not_your_submission',
      )
    }
  } else {
    // Every other action is teacher work on one course: the export names the course, and the rest name
    // a submission, which resolves to its course first. An assistant drafts and nothing more; a
    // co-teacher drafts, releases and regrades.
    const courseId =
      body.action === 'export'
        ? body.courseId
        : (courseOfSubmission(body.submissionId)?.courseId ?? 0)
    if (courseId === 0) return Response.json({ ok: false, error: 'not_found' }, { status: 404 })
    const power =
      body.action === 'draft' ? 'draft-grade' : body.action === 'release' ? 'release' : 'grade'
    const { actor, role: courseRole } = await classroomStaff(req, courseId, power)
    // The acting person is the verified account. A body that names someone else is refused rather
    // than rewritten, which is what `readCourseJson` did for this route; a body that leaves the field
    // out has it filled, which is also what it did.
    if (body.action === 'release') {
      if (body.releasedBy !== undefined && body.releasedBy !== actor.actorId) {
        throw new ApiError(403, 'not your account', undefined, 'actor_mismatch')
      }
      body.releasedBy = actor.actorId
    }
    if (body.action === 'regrade' || body.action === 'export') {
      if (body.actorId !== undefined && body.actorId !== actor.actorId) {
        throw new ApiError(403, 'not your account', undefined, 'actor_mismatch')
      }
      body.actorId = actor.actorId
    }
    if (body.action === 'regrade') {
      // #7580: the trail records the seat this person holds on THIS course, not the capability
      // their principal happens to carry. `actor.role` was the capability's answer, so a rostered
      // teacher who did not hold `courses.staff` was written down as `learner` - a wrong record
      // that nobody notices until somebody reads the trail to answer who regraded what.
      // Rows written before this commit therefore carry `learner` for such a teacher: read them as
      // "seat not resolved", not as "a learner regraded".
      regradeIdentity = {
        actorId: actor.actorId,
        role:
          courseRole === 'owner'
            ? 'publisher'
            : courseRole === 'co-teacher'
              ? 'assigned_teacher'
              : 'other',
      }
    }
  }
  const now = Date.now()
  const fail = (error: { code: string }) =>
    Response.json(
      { ok: false, error: error.code, detail: error },
      { status: STATUS[error.code] ?? 400 },
    )
  switch (body.action) {
    case 'draft': {
      const res = saveFeedback({
        submissionId: body.submissionId,
        picks: body.picks,
        notes: body.notes,
        overallNote: body.overallNote,
      })
      return res.ok
        ? Response.json({
            ok: true,
            total: res.total,
            arithmetic: totalFromPicks(body.picks).arithmetic,
          })
        : fail(res.error)
    }
    case 'release': {
      // Filled for every release above; the guard is here because the assignment does not narrow the
      // field's optional type inside the switch, and a cast would hide a release with no one's name on it.
      if (body.releasedBy === undefined)
        throw new ApiError(500, 'the release has no verified actor')
      const res = releaseFeedback(body.submissionId, body.releasedBy, now)
      return res.ok
        ? Response.json({ ok: true, total: res.total, releasedAt: now })
        : fail(res.error)
    }
    case 'regrade': {
      // The branch above fills this for every request that reaches this case; it is typed as
      // possibly-absent only because the switch cannot see `actor`. A guard rather than a cast: a cast
      // would hide exactly the value this route must never invent.
      if (!regradeIdentity) throw new ApiError(500, 'the regrade has no verified actor')
      const res = regrade({
        submissionId: body.submissionId,
        newTotal: body.newTotal,
        reason: body.reason,
        actorId: regradeIdentity.actorId,
        role: regradeIdentity.role,
        now,
      })
      return res.ok
        ? Response.json({ ok: true, change: res.change, notice: changeNotice(res.change) })
        : fail(res.error)
    }
    case 'request': {
      const res = requestRegrade({ submissionId: body.submissionId, note: body.note }, now)
      return res.ok ? Response.json({ ok: true }) : fail(res.error)
    }
    case 'read':
      return Response.json({ ok: true, read: markFeedbackRead(body.submissionId, now) })
    case 'export': {
      const rows = gradebookRows(body.courseId)
      const made = csvFor(rows)
      if (!made.ok) return fail(made.error)
      recordExport({ courseId: body.courseId, actorId: body.actorId, rowCount: rows.length }, now)
      return Response.json({
        ok: true,
        columns: csvHeader().split(','),
        rowCount: rows.length,
        csv: made.csv,
      })
    }
  }
})
