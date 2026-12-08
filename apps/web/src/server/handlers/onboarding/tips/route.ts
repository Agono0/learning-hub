/**
 * /api/onboarding/tips — the tip rules a screen acts on (spec 13.1328, 13.1339).
 *
 * GET answers this account's state for every tip this build ships, with the summary the reset line
 * states. POST applies one of the four actions the rules define: a showing, a silence, a replay, or a
 * reset of every tip. Nothing here decides a rule; each action calls the core function for it.
 */
import { z } from 'zod'
import { jsonError, readJson, withRoute } from '@/lib/api'
import { requireKeyHolds, requirePrincipal } from '@/lib/auth'
import {
  recordTipSeen,
  replayTipFor,
  resetTipsFor,
  silenceTipFor,
  tipStates,
} from '@learning-hub/db/repos/onboarding-tips'
import { isKnownTip, tipSummary } from '@learning-hub/core/onboarding-tips/tips'

export const access = {
  public: false,
  scope: 'actor',
  capabilities: ['content.edit', 'content.read'],
} as const

const bodySchema = z.object({
  action: z.enum(['seen', 'silence', 'replay', 'reset']),
  tipId: z.string().trim().min(1).max(80).optional(),
})

export const GET = withRoute(async (req: Request) => {
  const principal = requirePrincipal(req)
  requireKeyHolds(principal, 'content.read')
  const tips = tipStates(principal.actorId)
  return Response.json({ tips, summary: tipSummary(tips) })
})

export const POST = withRoute(async (req: Request) => {
  const principal = requirePrincipal(req)
  requireKeyHolds(principal, 'content.edit')
  const body = await readJson(req, bodySchema)
  const nowIso = new Date().toISOString()
  if (body.action === 'reset') {
    const tips = resetTipsFor(principal.actorId, nowIso)
    return Response.json({ tips, summary: tipSummary(tips) })
  }
  if (!body.tipId || !isKnownTip(body.tipId))
    return jsonError(400, 'Unknown tip', undefined, 'unknown_tip')
  const tipId = body.tipId
  if (body.action === 'seen') recordTipSeen(principal.actorId, tipId, nowIso)
  if (body.action === 'silence') silenceTipFor(principal.actorId, tipId, nowIso)
  if (body.action === 'replay') replayTipFor(principal.actorId, tipId, nowIso)
  const tips = tipStates(principal.actorId)
  return Response.json({ tips, summary: tipSummary(tips) })
})
