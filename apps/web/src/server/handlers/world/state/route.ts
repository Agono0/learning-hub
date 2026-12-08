/**
 * /api/world/state — Returns the 3D world state: avatar, study coin balance, plots, settings.
 */
import {
  getCoinBalance,
  getForestPlots,
  getUserAvatar,
  getWorldSettings,
} from '@learning-hub/db/repos/world'
import { withRoute } from '@/lib/api'
import { requirePrincipal } from '@/lib/auth'
import { worldUserId } from '@/server/handlers/world/owner'

export const access = { public: false, scope: 'actor', capability: 'content.read' } as const

export const GET = withRoute(async (req: Request) => {
  const principal = requirePrincipal(req, { capability: 'content.read' })
  const userId = worldUserId(principal)
  const avatar = getUserAvatar(userId)
  const balance = getCoinBalance(userId)
  const plots = getForestPlots(userId, 100)
  const settings = getWorldSettings(userId)

  return Response.json({
    ok: true,
    avatar,
    balance,
    plots,
    settings,
  })
})
