import { z } from 'zod'
import { PRIMING_LIMITS, primingSessionInputSchema } from '@learning-hub/core/coherence/priming'
import { dayKey } from '@learning-hub/core/streaks'
import { getPrimingSessions, recordPrimingSession } from '@learning-hub/db/repos/priming'
import { readJson, withRoute } from '@/lib/api'
import { requirePrincipal } from '@/lib/auth'

export const access = {
  public: false,
  scope: 'actor',
  capabilities: ['content.edit', 'content.read'],
} as const

/** The reader's offset, held to the real range of UTC offsets, so "today" is their own day. */
const tzOffsetSchema = z.coerce.number().int().min(-840).max(840)

/**
 * GET /api/physio/priming?limit=20&tzOffset=-120
 *
 * The newest finished priming sessions and what they add up to. `limit` is clamped to the read range
 * in core; `tzOffset` is the reader's own offset so the summary's "today" count follows their
 * calendar day instead of UTC's.
 */
export const GET = withRoute(async (req: Request) => {
  requirePrincipal(req, { capability: 'content.read' })
  const url = new URL(req.url)
  const asked = Number.parseInt(url.searchParams.get('limit') ?? '', 10)
  const limit = Number.isFinite(asked)
    ? Math.min(Math.max(asked, PRIMING_LIMITS.readLimit.min), PRIMING_LIMITS.readLimit.max)
    : undefined
  const tz = tzOffsetSchema.safeParse(url.searchParams.get('tzOffset') ?? '0')
  const today = dayKey(new Date(), tz.success ? tz.data : 0)
  return Response.json(getPrimingSessions({ limit, today }))
})

/**
 * POST /api/physio/priming — the Coherence studio's completion handler writes one finished session.
 *
 * The body is `primingSessionInputSchema`: the protocol, the planned seconds, the seconds the pacer
 * actually ran, the cycles it completed, the taps entered, the start and end instants and the surface
 * it was started from. There is no `completed` flag, because a stored row is a session that reached
 * its planned end, and no measurement field, because the studio reads no pulse signal. A body whose
 * practiced time does not reach the planned end answers 400 rather than storing a session that did
 * not happen.
 */
export const POST = withRoute(async (req: Request) => {
  requirePrincipal(req, { capability: 'content.edit' })
  const body = await readJson(req, primingSessionInputSchema)
  const session = recordPrimingSession(body)
  return Response.json({ session }, { status: 201 })
})
