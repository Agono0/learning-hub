/**
 * /api/social/seasons — 30-Tier Seasonal Study Pass progression and rewards.
 */
import { z } from 'zod'
import { calculateSeasonProgress, generateSeasonTiers } from '@learning-hub/core/guilds'
import { claimSeasonReward, getSeasonalProgress } from '@learning-hub/db/repos/guilds'
import { readJson, withRoute } from '@/lib/api'
import { requirePrincipal } from '@/lib/auth'

export const access = {
  public: false,
  scope: 'actor',
  capabilities: ['content.edit', 'content.read'],
} as const

// No `add_xp` action. Season XP is a server-side quantity: it is earned by recorded study, and the
// writer that credits it from a recorded session is the coin-mint path, which derives the amount from
// the server's own record. An action that took `xp` from the body let any `content.edit` caller set its
// own tier and claim the rewards attached to it. Until that writer lands, nothing writes XP from a
// request; the pass shows what the server already recorded.
const seasonActionSchema = z.discriminatedUnion('action', [
  z.object({
    action: z.literal('claim_reward'),
    tier: z.number().int().min(1).max(30),
    seasonId: z.string().optional(),
  }),
])

export const GET = withRoute(async (req: Request) => {
  requirePrincipal(req, { capability: 'content.read' })
  const url = new URL(req.url)
  const seasonId = url.searchParams.get('seasonId') || 'season-1'

  const progress = getSeasonalProgress(seasonId)
  const calculation = calculateSeasonProgress(progress.seasonXp, 30)
  const tiers = generateSeasonTiers(30)

  return Response.json({
    ok: true,
    seasonId,
    progress: {
      ...progress,
      ...calculation,
    },
    tiers,
  })
})

export const POST = withRoute(async (req: Request) => {
  requirePrincipal(req, { capability: 'content.edit' })
  const body = await readJson(req, seasonActionSchema)

  if (body.action === 'claim_reward') {
    const success = claimSeasonReward(body.tier, body.seasonId)
    const updated = getSeasonalProgress(body.seasonId)
    return Response.json({
      ok: success,
      progress: updated,
    })
  }

  return Response.json({ ok: false, error: 'Invalid action' }, { status: 400 })
})
