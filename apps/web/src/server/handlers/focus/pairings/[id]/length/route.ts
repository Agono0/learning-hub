/**
 * /api/focus/pairings/:id/length - the planned end, recorded once both are running.
 *
 * `plannedEndMs` is one of the three facts the frame carries, so something has to be able to set it
 * or the frame would always answer zero. It never changes a person's own length: `timing.ts` decides
 * what a length becomes after a pairing, and this route only records the number it is given. The
 * range is the one session lengths already use, so a pairing cannot be planned for a length the app
 * itself would refuse.
 */
import { z } from 'zod'
import { MAX_CUSTOM_MINUTES, MIN_CUSTOM_MINUTES } from '@learning-hub/core/focus/long/length'
import { planEnd } from '@learning-hub/core/focus/partner/lifecycle'
import { applyPairingState } from '@learning-hub/db/repos/focus-pairings'
import { ApiError, readJson, withRoute } from '@/lib/api'
import { requirePrincipal } from '@/lib/auth'
import { pairingFor, pairingScope } from '../../_shared'

export const access = { public: false, scope: 'actor', capability: 'study.state' } as const

const lengthSchema = z.object({
  minutes: z.number().int().min(MIN_CUSTOM_MINUTES).max(MAX_CUSTOM_MINUTES),
})

/** POST /api/focus/pairings/:id/length - set the planned end from a session length. */
export const POST = withRoute(async (req: Request, ctx: { params: Promise<{ id: string }> }) => {
  const principal = requirePrincipal(req, { capability: 'study.state', allowMember: true })
  const scope = pairingScope(principal)
  const { id } = await ctx.params
  const row = pairingFor(id, principal, scope)
  if (row.status !== 'running' || row.startsAtMs === null) {
    throw new ApiError(409, 'That pairing has not started yet', undefined, 'not_running')
  }
  const body = await readJson(req, lengthSchema)
  const stored = applyPairingState(planEnd(row, body.minutes), { scope })
  return Response.json({ ok: true, pairingId: stored.id, plannedEndMs: stored.plannedEndMs })
})
