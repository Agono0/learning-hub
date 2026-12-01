/**
 * Accommodations (LMS-169 to LMS-175). GET gives a learner their own line and nothing else, and a
 * teacher the course grants with a count and the term review. POST grants, withdraws, decides a
 * review, hides the learner's own line or asks for a review.
 */
import { z } from 'zod'
import {
  accommodationsOf,
  decideReview,
  grantAccommodation,
  learnerLineFor,
  requestReview,
  reviewList,
  setLearnerHidden,
  withdrawAccommodation,
} from '@learning-hub/db'
import { withRoute } from '@/lib/api'
import { authorityRefusal } from '@/server/authority'
import { courseActor, readCourseJson } from '@/server/curriculum-identity'
import { readJson, withRoute } from '@/lib/api'
import { bindCourseActor } from '@/server/curriculum-identity'
import { requirePrincipal } from '@/lib/auth'

/** Access declaration (PRM-080): a workspace route, denied by default. */
export const access = {
  visibility: 'workspace' as const,
  capability: 'courses.accommodations.manage',
}

const factor = z.union([
  z.object({ kind: z.literal('percent'), percent: z.number().int().positive() }),
  z.object({ kind: z.literal('minutes'), minutes: z.number().int().positive() }),
])

const bodySchema = z.discriminatedUnion('action', [
  z.object({
    action: z.literal('grant'),
    courseId: z.number().int().positive(),
    userId: z.string().trim().min(1),
    factor,
    reason: z.string().max(500),
    note: z.string().max(500).optional(),
    grantedBy: z.string().trim().min(1),
  }),
  z.object({
    action: z.literal('withdraw'),
    accommodationId: z.number().int().positive(),
  }),
  z.object({
    action: z.literal('review'),
    reviewId: z.number().int().positive(),
    decision: z.enum(['keep', 'end']),
    reviewerId: z.string().trim().min(1),
  }),
  z.object({
    action: z.literal('request'),
    courseId: z.number().int().positive(),
    userId: z.string().trim().min(1),
  }),
  z.object({
    action: z.literal('hide'),
    accommodationId: z.number().int().positive(),
    hidden: z.boolean(),
  }),
])

const STATUS: Record<string, number> = {
  not_found: 404,
  already_withdrawn: 409,
  bad_factor: 400,
  reason_required: 400,
  note_too_long: 400,
}

export const GET = withRoute(async (req: Request) => {
  const actor = await courseActor(req)
  requirePrincipal(req)
  const params = new URL(req.url).searchParams
  const courseId = Number(params.get('courseId'))
  if (!Number.isInteger(courseId) || courseId <= 0) {
    return Response.json({ ok: false, error: 'pass courseId' }, { status: 400 })
  }
  const learnerId = params.get('learnerId')
  const role = params.get('role') ?? 'learner'
  const staff = actor.role === 'publisher'
  if (role === 'learner') {
    // A learner's own line is keyed on the verified account. Only course staff may name another
    // learner here; for everyone else the query string is ignored, never trusted.
    const target = staff && learnerId !== null ? learnerId : actor.actorId
    const own = accommodationsOf(courseId).find(
      (row) => row.userId === target && row.withdrawnAt === null,
    )
    return Response.json({
      ok: true,
      line: learnerLineFor(courseId, target, { locale: params.get('locale') ?? 'en' }),
      accommodationId: own ? Number(own.id) : null,
    })
  }
  if (role !== 'owner' && role !== 'teacher') {
    return Response.json({ ok: false, error: 'bad_role' }, { status: 400 })
  }
  if (!staff) return authorityRefusal('The staff view of accommodations')
  const rows = accommodationsOf(courseId)
  const termStart = Number(params.get('termStart') ?? Date.now())
  const termEnd = Number(params.get('termEnd') ?? termStart + 90 * 24 * 60 * 60 * 1000)
  return Response.json({
    ok: true,
    accommodations: rows,
    count: role === 'owner' ? rows.filter((row) => row.withdrawnAt === null).length : null,
    reviews: role === 'owner' ? reviewList(courseId, termStart, termEnd) : [],
  })
})

export const POST = withRoute(async (req: Request) => {
  const body = await readCourseJson(req, bodySchema)
  requirePrincipal(req)
  const body = await readJson(req, bodySchema)
  await bindCourseActor(req, body)
  const fail = (error: { code: string; detail?: string }) =>
    Response.json(
      { ok: false, error: error.code, detail: { ...error, code: error.code } },
      { status: STATUS[error.code] ?? 400 },
    )
  switch (body.action) {
    case 'grant': {
      const res = grantAccommodation({
        courseId: body.courseId,
        userId: body.userId,
        factor: body.factor,
        reason: body.reason,
        note: body.note,
        grantedBy: body.grantedBy,
      })
      return res.ok ? Response.json({ ok: true, accommodations: res.accommodations }) : fail(res)
    }
    case 'withdraw': {
      const res = withdrawAccommodation(body.accommodationId)
      return res.ok ? Response.json({ ok: true, accommodations: res.accommodations }) : fail(res)
    }
    case 'review': {
      const item = decideReview(body.reviewId, body.decision, body.reviewerId)
      return item
        ? Response.json({ ok: true, item })
        : Response.json({ ok: false, error: 'not_found' }, { status: 404 })
    }
    case 'request': {
      const item = requestReview(body.courseId, body.userId)
      return item
        ? Response.json({ ok: true, item })
        : Response.json({ ok: false, error: 'not_found' }, { status: 404 })
    }
    case 'hide': {
      const rows = setLearnerHidden(body.accommodationId, body.hidden)
      return rows
        ? Response.json({ ok: true, accommodations: rows })
        : Response.json({ ok: false, error: 'not_found' }, { status: 404 })
    }
  }
})
