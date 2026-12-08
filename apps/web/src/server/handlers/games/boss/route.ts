/**
 * /api/games/boss — Solo Boss Battles derived from revlog.
 */
import { z } from 'zod'
import { BOSS_ROSTER } from '@learning-hub/core/boss'
import {
  getActiveBossBattle,
  startBossBattle,
  syncBossBattleProgress,
} from '@learning-hub/db/repos/social'
import { readJson, withRoute } from '@/lib/api'
import { requirePrincipal } from '@/lib/auth'

export const access = {
  public: false,
  scope: 'actor',
  capabilities: ['content.edit', 'content.read'],
} as const

const bossActionSchema = z.object({
  action: z.enum(['start', 'sync']),
  bossKey: z.string().optional(),
})

export const GET = withRoute(async (req: Request) => {
  requirePrincipal(req, { capability: 'content.read' })
  const active = getActiveBossBattle()
  return Response.json({
    ok: true,
    active,
    roster: Object.values(BOSS_ROSTER),
  })
})

export const POST = withRoute(async (req: Request) => {
  requirePrincipal(req, { capability: 'content.edit' })
  const body = await readJson(req, bossActionSchema)

  if (body.action === 'start') {
    const started = startBossBattle(body.bossKey ?? 'chronos')
    return Response.json({ ok: true, battle: started })
  }

  // Sync turn
  const synced = syncBossBattleProgress()
  return Response.json({ ok: true, ...synced })
})
