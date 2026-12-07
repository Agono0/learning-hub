/**
 * /api/curriculum/grading: feedback, grade changes and the gradebook export (spec LMS-095 to
 * LMS-097). A learner reads released feedback only; a regrade keeps the earlier total and needs a
 * reason and a teacher role checked here; the export is CSV with the fixed columns and carries no
 * submission text, files or notes.
 *
 * Every method asks the principal for a capability, so a key minted for another surface cannot act
 * as its owner here (#2816).
 */
import { z } from 'zod'
import {
  changeNotice,
  certificateUnaffected,
  csvFor,
  csvHeader,
  totalFromPicks,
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
import { withRoute } from '@/lib/api'
import { courseActor, readCourseJson } from '@/server/curriculum-identity'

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
    releasedBy: z.string().trim().min(1),
  }),
  z.object({
    action: z.literal('regrade'),
    submissionId: id,
    newTotal: z.number().int().min(0),
    reason: z.string().trim().min(1).max(500),
    actorId: z.string().trim().min(1),
    role: z.enum(['assigned_teacher', 'publisher', 'learner', 'other']),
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
  await courseActor(req, 'courses.staff')
  const url = new URL(req.url)
  const raw = url.searchParams.get('submissionId')
  if (raw === null) return Response.json({ ok: false, error: 'pass submissionId' }, { status: 400 })
  const submissionId = Number(raw)
  if (!Number.isInteger(submissionId) || submissionId <= 0) {
    return Response.json({ ok: false, error: 'pass submissionId' }, { status: 400 })
  }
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
  // The gate this route means: every action here is teacher work - drafting feedback, releasing it,
  // a regrade with a reason, the gradebook export - and `request`/`read` are the learner's two
  // actions, which no screen calls today. `courses.staff` is asked of the principal, so a key
  // minted for another surface is refused on its own scopes rather than acting with its owner's
  // (#2816). A learner surface that needs `request` or `read` needs its own capability first.
  const body = await readCourseJson(req, bodySchema, 'courses.staff')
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
      const res = releaseFeedback(body.submissionId, body.releasedBy, now)
      return res.ok
        ? Response.json({ ok: true, total: res.total, releasedAt: now })
        : fail(res.error)
    }
    case 'regrade': {
      const res = regrade({
        submissionId: body.submissionId,
        newTotal: body.newTotal,
        reason: body.reason,
        actorId: body.actorId,
        role: body.role,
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
