/**
 * /api/social/tutor-requests: a learner asks a tutor for help and the tutor answers (spec SOC-1102,
 * SOC-1103). A decline carries a reason from the fixed list, an unanswered ask expires at 72 hours
 * instead of reading as a refusal, and there is no price, rating or score anywhere.
 */
import { z } from 'zod'
import {
  answerRequest,
  askForTutor,
  learnerDeclineTimes,
  requestsFor,
} from '@learning-hub/db/repos/tutor-requests'
import { DECLINE_REASONS, suggestsCourseMaterial } from '@learning-hub/core/tutoring'
import { ApiError, readJson, withRoute } from '@/lib/api'
import { bindCaller, withSessionAlias, callerAlias } from '@/server/social/identity'
import { limitRefusal } from '@/server/social/write-guard'

export const access = { public: false, scope: 'actor' } as const

const alias = z.string().trim().min(1).max(60)

const bodySchema = z.discriminatedUnion('action', [
  z.object({
    action: z.literal('ask'),
    learner: alias,
    tutor: alias,
    course: z.string().trim().min(1).max(120),
    topic: z.string().trim().max(200).optional(),
    rangeStart: z.number().int().positive(),
    rangeEnd: z.number().int().positive(),
    mode: z.enum(['single', 'open']).default('single'),
  }),
  z.object({
    action: z.literal('answer'),
    alias,
    requestId: z.string().min(1).max(64),
    answer: z.enum(['accept', 'decline']),
    reason: z.enum(DECLINE_REASONS).nullish(),
  }),
])

const STATUS: Record<string, number> = {
  not_found: 404,
  not_tutor: 403,
  not_learner: 403,
  same_person: 400,
  bad_range: 400,
  already_answered: 409,
  expired: 409,
  bad_reason: 400,
  declined_twice: 409,
  too_many_open: 429,
  cap_reached: 409,
}

function newId(): string {
  const b = new Uint8Array(9)
  globalThis.crypto.getRandomValues(b)
  return `tr_${Array.from(b, (x) => x.toString(16).padStart(2, '0')).join('')}`
}

/**
 * The suggestion never breaks the list. A failure in the count downgrades to absent rather than
 * propagating, because the learner came for the requests, not for the nudge (SOC-1107 rule 4).
 */
export function nudgeFor(compute: () => boolean): boolean {
  try {
    return compute() === true
  } catch {
    return false
  }
}

export const GET = withRoute(async (req: Request) => {
  const who = await callerAlias(req)
  const now = Date.now()
  return Response.json({
    ok: true,
    ...requestsFor(who, now),
    nudge: nudgeFor(() => suggestsCourseMaterial(learnerDeclineTimes(who), now)),
  })
})

export const POST = withRoute(async (req: Request) => {
  const body = await readJson(await withSessionAlias(req), bodySchema)
  const caller = await bindCaller(req, body)
  const now = Date.now()
  const fail = (error: { code: string }) =>
    Response.json(
      { ok: false, error: error.code, detail: error },
      { status: STATUS[error.code] ?? 400 },
    )

  if (body.action === 'ask') {
    // The asker is the acting person here, so the learner in the body must be the caller.
    if (body.learner !== caller.alias) {
      throw new ApiError(403, 'not your handle', undefined, 'alias_mismatch')
    }
    const refused = limitRefusal(body.learner, 'question', now)
    if (refused) {
      return Response.json(
        { ok: false, error: refused.error, detail: refused.detail },
        { status: refused.status },
      )
    }
    const res = askForTutor({ ...body, id: newId() }, now)
    return res.ok ? Response.json({ ok: true, request: res.request }) : fail(res.error)
  }
  const refused = limitRefusal(body.alias, 'answer', now)
  if (refused) {
    return Response.json(
      { ok: false, error: refused.error, detail: refused.detail },
      { status: refused.status },
    )
  }
  const res = answerRequest(body.requestId, body.alias, body.answer, body.reason ?? null, now)
  return res.ok ? Response.json({ ok: true, request: res.request }) : fail(res.error)
})
