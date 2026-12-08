/**
 * Accommodations (LMS-169 to LMS-175). GET gives a learner their own line and nothing else, and a
 * teacher the course grants with a count and the term review. POST grants, withdraws, decides a
 * review, hides the learner's own line or asks for a review.
 *
 * The two POST actions that are staff work - granting, withdrawing and deciding a review - check
 * the staff seat on the course before they run, the same way the staff view of GET does. The two
 * that are a learner's own - asking for a review and hiding a line - are allowed for a caller who is not
 * staff only when the row or the named learner is the caller's own account. The acting account is
 * the verified principal: `readCourseJson` rewrites the actor fields to it and refuses a mismatch.
 */
import { z } from 'zod'
import {
  accommodationById,
  accommodationsOf,
  decideReview,
  grantAccommodation,
  learnerLineFor,
  requestReview,
  reviewList,
  setLearnerHidden,
  withdrawAccommodation,
} from '@learning-hub/db/repos/accommodations'
import { withRoute } from '@/lib/api'
import { authorityRefusal } from '@/server/authority'
import { isCourseStaff, isCourseStaffForAnyCourse } from '@/server/classroom'
import { courseActor, readCourseJson } from '@/server/curriculum-identity'
import { requireCourseStanding } from '@/server/course-scope'

/** Access declaration (PRM-080): a workspace route, denied by default. */
export const access = { public: false, scope: 'actor', capability: 'content.read' } as const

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
  const actor = await courseActor(req, 'content.read')
  const params = new URL(req.url).searchParams
  const courseId = Number(params.get('courseId'))
  if (!Number.isInteger(courseId) || courseId <= 0) {
    return Response.json({ ok: false, error: 'pass courseId' }, { status: 400 })
  }
  requireCourseStanding(actor, courseId)
  const learnerId = params.get('learnerId')
  const role = params.get('role') ?? 'learner'
  const staff = isCourseStaff(actor, courseId)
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
  // Who is acting, resolved from the request's credentials before any of the body is read. The
  // role comes from the capability the principal holds, never from a field (curriculum-identity).
  const actor = await courseActor(req, 'content.read')
  const body = await readCourseJson(req, bodySchema, 'content.read')
  // #7580: every branch names its course - from the body, or from the row it acts on - so the staff
  // question is asked per branch. The one exception is `review`, which names a review and no
  // course, so it stays an install-level staff action and says so where it is checked.
  // grant and request name their course; the two that name an accommodation take it from the row.
  if ('courseId' in body) requireCourseStanding(actor, body.courseId)
  // #8272: `grantedBy` and `reviewerId` are the verified caller, never a field. A body that names
  // another account is refused rather than quietly replaced, which is what `extensions` and `marks`
  // already do with the same field: a grant or a review attributed to somebody who did not make it is
  // a record a later reader cannot trust.
  const namedBy =
    'grantedBy' in body ? body.grantedBy : 'reviewerId' in body ? body.reviewerId : undefined
  if (namedBy !== undefined && namedBy !== actor.actorId) {
    return authorityRefusal('Naming another account as the one acting')
  }
  const fail = (error: { code: string; detail?: string }) =>
    Response.json(
      { ok: false, error: error.code, detail: { ...error, code: error.code } },
      { status: STATUS[error.code] ?? 400 },
    )
  switch (body.action) {
    case 'grant': {
      // A grant changes what a learner is allowed in an assessment. Only course staff may write one.
      if (!isCourseStaff(actor, body.courseId)) return authorityRefusal('Granting an accommodation')
      const res = grantAccommodation({
        courseId: body.courseId,
        userId: body.userId,
        factor: body.factor,
        reason: body.reason,
        note: body.note,
        grantedBy: actor.actorId,
      })
      return res.ok ? Response.json({ ok: true, accommodations: res.accommodations }) : fail(res)
    }
    case 'withdraw': {
      const line = accommodationById(body.accommodationId)
      if (line) requireCourseStanding(actor, line.courseId)
      if (!line || !isCourseStaff(actor, line.courseId))
        return authorityRefusal('Withdrawing an accommodation')
      const res = withdrawAccommodation(body.accommodationId)
      return res.ok ? Response.json({ ok: true, accommodations: res.accommodations }) : fail(res)
    }
    case 'review': {
      // A review names no course, so there is nothing to scope this to: it is an install-level
      // staff action, and the capability is the right question here (#7580).
      if (!isCourseStaffForAnyCourse(actor)) return authorityRefusal('Deciding an accommodation review')
      const item = decideReview(body.reviewId, body.decision, actor.actorId)
      return item
        ? Response.json({ ok: true, item })
        : Response.json({ ok: false, error: 'not_found' }, { status: 404 })
    }
    case 'request': {
      // A learner asks for a review of their own line; staff may ask on anyone's behalf.
      if (!isCourseStaff(actor, body.courseId) && body.userId !== actor.actorId)
        return authorityRefusal('Asking for a review of another learner')
      const item = requestReview(body.courseId, body.userId)
      return item
        ? Response.json({ ok: true, item })
        : Response.json({ ok: false, error: 'not_found' }, { status: 404 })
    }
    case 'hide': {
      // Hiding changes only how the line is shown, but it is still the learner's own line.
      const own = accommodationById(body.accommodationId)
      if (own) requireCourseStanding(actor, own.courseId)
      if (!own || !isCourseStaff(actor, own.courseId)) {
        const row = own
        if (!row || row.userId !== actor.actorId)
          return authorityRefusal("Hiding another learner's line")
      }
      const rows = setLearnerHidden(body.accommodationId, body.hidden)
      return rows
        ? Response.json({ ok: true, accommodations: rows })
        : Response.json({ ok: false, error: 'not_found' }, { status: 404 })
    }
  }
})
