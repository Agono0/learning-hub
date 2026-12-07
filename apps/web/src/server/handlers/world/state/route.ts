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

export const GET = withRoute(async (req: Request) => {
  requirePrincipal(req, { capability: 'content.read' })
  const avatar = getUserAvatar('default')
  const balance = getCoinBalance('default')
  const plots = getForestPlots('default', 100)
  const settings = getWorldSettings('default')

  return Response.json({
    ok: true,
    avatar,
    balance,
    plots,
    settings,
  })
})
