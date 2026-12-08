/**
 * GET /api/curriculum/certificate-check?code=... (LMS-133). Looks a code up and answers what a
 * code may show: found or not, the state, the course title and the date. Never the score, and a
 * revoked code shows its state and course title only. A partial or mistyped code is simply not
 * found, with no suggestions. A signed-in session is required, and lookups are limited per
 * account per minute; the limit is stated once it is hit.
 */
import { CHECK_DISCLAIMER, lookupAllowed } from '@learning-hub/core/courses'
import { checkCode } from '@learning-hub/db/repos/certificate-lifecycle'
import { withRoute } from '@/lib/api'
import { courseActor } from '@/server/curriculum-identity'

export const access = { public: false, scope: 'actor', capability: 'exam.read' } as const

const recent = new Map<string, number[]>()

export const GET = withRoute(async (req: Request) => {
  const actor = await courseActor(req, 'exam.read')
  const code = new URL(req.url).searchParams.get('code') ?? ''
  const now = Date.now()
  const mine = (recent.get(actor.actorId) ?? []).filter((t) => now - t < 60_000)
  const gate = lookupAllowed(mine, now)
  if (!gate.allowed) {
    recent.set(actor.actorId, mine)
    return Response.json(
      { ok: false, error: 'rate_limited', message: gate.message },
      { status: 429 },
    )
  }
  recent.set(actor.actorId, [...mine, now])
  return Response.json({ ok: true, check: checkCode(code, now), disclaimer: CHECK_DISCLAIMER })
})
