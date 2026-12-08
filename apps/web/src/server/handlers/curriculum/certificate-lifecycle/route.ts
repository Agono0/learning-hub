/**
 * Certificate after issue (LMS-131, LMS-132, LMS-134). GET returns the certificate for a course
 * with its state, expiry and history. POST acts on it: re-issue (same code, only after a current,
 * complete audit), re-certify an expired one (new code), the holder's display name, and, for course
 * staff only, revoke and the validity period. The actor is the verified caller. A body that names
 * an actor is refused unless it is the caller. The revoke reason and note are only ever returned
 * to staff.
 */
import { z } from 'zod'
import {
  getCertificateView,
  recertify,
  reissue,
  revoke,
  setHolderName,
  setValidity,
} from '@learning-hub/db/repos/certificate-lifecycle'
import { ApiError, readJson, withRoute } from '@/lib/api'
import { isCourseStaff } from '@/server/classroom'
import { courseActor } from '@/server/curriculum-identity'
import { requireCourseStanding } from '@/server/course-scope'

export const access = { public: false, scope: 'actor', capability: 'content.read' } as const

const courseId = z.number().int().positive()
const learnerId = z.string().trim().min(1).max(200)
const bodySchema = z.discriminatedUnion('action', [
  z.object({ action: z.literal('reissue'), courseId, learnerId: learnerId.optional() }).strict(),
  z.object({ action: z.literal('recertify'), courseId, learnerId: learnerId.optional() }).strict(),
  z
    .object({
      action: z.literal('holder'),
      courseId,
      name: z.string().max(200).nullable(),
      learnerId: learnerId.optional(),
    })
    .strict(),
  z
    .object({
      action: z.literal('revoke'),
      courseId,
      reason: z.string().max(40),
      note: z.string().max(2000).default(''),
      learnerId: learnerId.optional(),
    })
    .strict(),
  z
    .object({ action: z.literal('validity'), courseId, months: z.number().int().nullable() })
    .strict(),
])

const STATUS: Record<string, number> = {
  unknown_course: 404,
  no_certificate: 404,
  bad_reason: 400,
  bad_period: 400,
  revoked: 409,
  audit_missing: 409,
  audit_stale: 409,
  audit_incomplete: 409,
  nothing_changed: 409,
  not_expired: 409,
}

export const GET = withRoute(async (req: Request) => {
  const actor = await courseActor(req, 'content.read')
  const url = new URL(req.url)
  if (url.searchParams.has('userId')) {
    throw new ApiError(403, 'The certificate is read as you', undefined, 'actor_mismatch')
  }
  const raw = url.searchParams.get('courseId')
  const id = Number(raw)
  if (raw === null || !Number.isInteger(id) || id <= 0) {
    return Response.json({ ok: false, error: 'pass courseId' }, { status: 400 })
  }
  requireCourseStanding(actor, id)
  const staff = isCourseStaff(actor, id)
  // Strict equality on the raw parameter: no trimming, no prefix match, no coercion. A caller who is
  // neither staff nor this learner gets the refusal this route has always given for another id.
  const named = url.searchParams.get('learnerId')
  if (named !== null && named !== actor.actorId && !staff) {
    throw new ApiError(403, 'The certificate is always read as you', undefined, 'actor_mismatch')
  }
  const certificate = getCertificateView(id, named ?? actor.actorId, staff)
  return Response.json({ ok: true, staff, certificate })
})

export const POST = withRoute(async (req: Request) => {
  const actor = await courseActor(req, 'content.read')
  const body = await readJson(req, bodySchema)
  requireCourseStanding(actor, body.courseId)
  const staff = isCourseStaff(actor, body.courseId)
  const who = { id: actor.actorId, role: staff ? 'publisher' : actor.role }
  const staffOnly = body.action === 'revoke' || body.action === 'validity'
  if (staffOnly && !staff) {
    throw new ApiError(403, 'Only course staff can do that', undefined, 'staff_only')
  }
  // The check comes before the learner is resolved, so a handler that is not allowed to act for
  // someone else never holds their id, not even for one statement.
  const named = 'learnerId' in body ? body.learnerId : undefined
  if (named !== undefined && named !== actor.actorId && !staff) {
    throw new ApiError(403, 'The certificate is always read as you', undefined, 'actor_mismatch')
  }
  const learner = named ?? actor.actorId
  const res =
    body.action === 'reissue'
      ? reissue(body.courseId, who, Date.now(), undefined, learner)
      : body.action === 'recertify'
        ? recertify(body.courseId, who, Date.now(), undefined, learner)
        : body.action === 'holder'
          ? setHolderName(body.courseId, body.name, who, Date.now(), undefined, learner)
          : body.action === 'revoke'
            ? revoke(
                body.courseId,
                { reason: body.reason, note: body.note },
                who,
                Date.now(),
                undefined,
                learner,
              )
            : setValidity(body.courseId, body.months, who)
  if (res.ok) return Response.json({ ok: true, result: res.value })
  return Response.json(
    { ok: false, error: res.error.code },
    { status: STATUS[res.error.code] ?? 400 },
  )
})
