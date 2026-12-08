/**
 * /api/social/tutor-negotiation: counter-propose a time on a tutoring request, accept the other
 * side's counter, and set or read the weekly cap on accepted sessions (spec SOC-402 rules 5 and
 * 7). Two counters in a row end the request, which then reads as expired and never as declined.
 * No contact detail, price or rating is stored or returned.
 */
import { z } from 'zod'
import {
  acceptCounter,
  capAvailability,
  counterRequest,
  listRequestCounters,
  setWeeklyCap,
} from '@learning-hub/db/repos/tutor-attendance'
import { SESSION_MINUTES } from '@learning-hub/core/tutoring'
import { ApiError, readJson, withRoute } from '@/lib/api'
import { requirePrincipal } from '@/lib/auth'
import { bindCaller, withSessionAlias, callerAlias } from '@/server/social/identity'

export const access = {
  public: false,
  scope: 'actor',
  capabilities: ['content.edit', 'content.read'],
} as const

const alias = z.string().trim().min(1).max(60)
const requestId = z.string().min(1).max(64)

const bodySchema = z.discriminatedUnion('action', [
  z.object({
    action: z.literal('counter'),
    alias,
    requestId,
    startsAt: z.number().int().positive(),
    minutes: z
      .number()
      .int()
      .refine((m) => (SESSION_MINUTES as readonly number[]).includes(m)),
  }),
  z.object({ action: z.literal('accept'), alias, requestId }),
  z.object({ action: z.literal('cap'), alias, cap: z.number().int().min(1).max(50).nullable() }),
])

const STATUS: Record<string, number> = {
  not_found: 404,
  not_party: 403,
  not_pending: 409,
  expired: 409,
  same_side: 409,
  bad_time: 400,
  bad_minutes: 400,
  limit: 409,
  no_open_counter: 409,
  own_counter: 409,
  bad_cap: 400,
}

function newId(): string {
  const b = new Uint8Array(9)
  globalThis.crypto.getRandomValues(b)
  return `tc_${Array.from(b, (x) => x.toString(16).padStart(2, '0')).join('')}`
}

/**
 * GET ?requestId= lists the counters; GET ?tutor= shows that tutor's cap and slots left.
 *
 * The ?tutor= read is deliberately unbound: the cap and the slots left are public availability
 * data, per SOC-402 rule 7 ("a tutor can set a weekly cap on accepted sessions, and the cap is
 * visible to a requester as availability"), and capAvailability is documented as "what a
 * requester sees". It returns a cap and a count, never a name, a contact detail or a session.
 * Anything added to this response beyond those two numbers needs a binding check first.
 */
export const GET = withRoute(async (req: Request) => {
  requirePrincipal(req, { capability: 'content.read' })
  await callerAlias(req)
  const url = new URL(req.url)
  const tutor = url.searchParams.get('tutor')
  if (tutor) return Response.json({ ok: true, ...capAvailability(tutor, Date.now()) })
  const id = url.searchParams.get('requestId')
  if (!id) throw new ApiError(400, 'requestId or tutor is required', undefined, 'bad_request')
  return Response.json({ ok: true, counters: listRequestCounters(id) })
})

export const POST = withRoute(async (req: Request) => {
  requirePrincipal(req, { capability: 'content.edit' })
  const body = await readJson(await withSessionAlias(req), bodySchema)
  await bindCaller(req, body)
  const now = Date.now()
  const fail = (error: { code: string }) =>
    Response.json(
      { ok: false, error: error.code, detail: error },
      { status: STATUS[error.code] ?? 400 },
    )
  if (body.action === 'counter') {
    const res = counterRequest(
      {
        id: newId(),
        requestId: body.requestId,
        alias: body.alias,
        startsAt: body.startsAt,
        minutes: body.minutes,
      },
      now,
    )
    return res.ok
      ? Response.json({ ok: true, counter: res.counter, requestEnded: res.requestEnded })
      : fail(res.error)
  }
  if (body.action === 'accept') {
    const res = acceptCounter(body.requestId, body.alias, now)
    return res.ok ? Response.json({ ok: true, counter: res.counter }) : fail(res.error)
  }
  const res = setWeeklyCap(body.alias, body.cap, now)
  return res.ok ? Response.json({ ok: true, cap: res.cap }) : fail(res.error)
})
