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
} from '@learning-hub/db'
import { ApiError, readJson, withRoute } from '@/lib/api'
import { courseActor } from '@/server/curriculum-identity'

const courseId = z.number().int().positive()
const bodySchema = z.discriminatedUnion('action', [
  z.object({ action: z.literal('reissue'), courseId }).strict(),
  z.object({ action: z.literal('recertify'), courseId }).strict(),
  z
    .object({ action: z.literal('holder'), courseId, name: z.string().max(200).nullable() })
    .strict(),
  z
    .object({
      action: z.literal('revoke'),
      courseId,
      reason: z.string().max(40),
      note: z.string().max(2000).default(''),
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
  const actor = await courseActor(req)
  const url = new URL(req.url)
  if (url.searchParams.has('userId') || url.searchParams.has('learnerId')) {
    throw new ApiError(403, 'The certificate is always read as you', undefined, 'actor_mismatch')
  }
  const raw = url.searchParams.get('courseId')
  const id = Number(raw)
  if (raw === null || !Number.isInteger(id) || id <= 0) {
    return Response.json({ ok: false, error: 'pass courseId' }, { status: 400 })
  }
  const staff = actor.role === 'publisher'
  const certificate = getCertificateView(id, staff)
  return Response.json({ ok: true, staff, certificate })
})

export const POST = withRoute(async (req: Request) => {
  const actor = await courseActor(req)
  const body = await readJson(req, bodySchema)
  const who = { id: actor.actorId, role: actor.role }
  const staffOnly = body.action === 'revoke' || body.action === 'validity'
  if (staffOnly && actor.role !== 'publisher') {
    throw new ApiError(403, 'Only course staff can do that', undefined, 'staff_only')
  }
  const res =
    body.action === 'reissue'
      ? reissue(body.courseId, who)
      : body.action === 'recertify'
        ? recertify(body.courseId, who)
        : body.action === 'holder'
          ? setHolderName(body.courseId, body.name, who)
          : body.action === 'revoke'
            ? revoke(body.courseId, { reason: body.reason, note: body.note }, who)
            : setValidity(body.courseId, body.months, who)
  if (res.ok) return Response.json({ ok: true, result: res.value })
  return Response.json(
    { ok: false, error: res.error.code },
    { status: STATUS[res.error.code] ?? 400 },
  )
})
