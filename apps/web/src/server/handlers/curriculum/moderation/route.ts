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
} from '@learning-hub/db'
import { withRoute } from '@/lib/api'
import { readCourseJson } from '@/server/curriculum-identity'
import { callerRefusal } from '@/server/authority'
import { requirePrincipal } from '@/lib/auth'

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
  requirePrincipal(req)
  const readRefusal = callerRefusal(req, 'Reading moderation')
  if (readRefusal) return readRefusal
  const url = new URL(req.url)
  const submission = url.searchParams.get('submissionId')
  const assignment = url.searchParams.get('assignmentId')
  if (submission !== null) {
    const submissionId = Number(submission)
    if (!Number.isInteger(submissionId) || submissionId <= 0) {
      return Response.json({ ok: false, error: 'pass submissionId' }, { status: 400 })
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
    return Response.json({ ok: true, ...releaseView(assignmentId) })
  }
  return Response.json({ ok: false, error: 'pass submissionId or assignmentId' }, { status: 400 })
})

export const POST = withRoute(async (req: Request) => {
  const body = await readCourseJson(req, bodySchema)
  requirePrincipal(req)
  const body = await readJson(req, bodySchema)
  await bindCourseActor(req, body)
  const moderationRefusal = callerRefusal(req, 'Moderation')
  if (moderationRefusal) return moderationRefusal
  const fail = (error: { code: string; detail?: string; blockers?: string[] }) =>
    Response.json(
      { ok: false, error: error.code, detail: { ...error, code: error.code } },
      { status: STATUS[error.code] ?? 400 },
    )
  switch (body.action) {
    case 'mark': {
      const res = recordMark(body.submissionId, {
        markerId: body.markerId,
        kind: body.kind,
        value: body.value,
        comments: body.comments,
      })
      return res.ok ? Response.json({ ok: true, ...res.view }) : fail(res)
    }
    case 'adjudicate': {
      const res = adjudicate(body.submissionId, {
        adjudicatorId: body.adjudicatorId,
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
        actorId: body.actorId,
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
