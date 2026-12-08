/**
 * /api/hud/quick-review — Returns top due cards for fast desktop HUD micro-review.
 */
import { queryLimit } from '@/lib/query-params'
import { getDueCardsForAudio } from '@learning-hub/db/repos/audio'
import { withRoute } from '@/lib/api'
import { requirePrincipal } from '@/lib/auth'
import { writeScope } from '@/server/write-scope'

export const access = { public: false, scope: 'actor', capability: 'content.read' } as const

export const GET = withRoute(async (req: Request) => {
  const principal = requirePrincipal(req, { capability: 'content.read' })
  const url = new URL(req.url)
  const limit = queryLimit(url.searchParams, 3, 10)

  const cards = getDueCardsForAudio(limit, undefined, undefined, writeScope(principal))
  return Response.json({
    ok: true,
    cards,
  })
})
