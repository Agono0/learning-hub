/**
 * GET /api/home/landing?workspaceId=&deepLink?&lastPageId? — where the app opens (spec 04.44
 * PGS-551). The person's stored landing choice (or the space's, when spaces land), a deep link
 * always wins, and a chosen page that is gone falls back to Home once. `resolveLanding` in core
 * decides; this route supplies the stored choice, today's daily page and the page-exists answer.
 */
import { getHomePrefs } from '@learning-hub/db/repos/home-prefs'
import { listStoredPages } from '@learning-hub/db/repos/pages'
import { localDateKey } from '@learning-hub/core/pages/daily'
import { resolveLanding, type LandingChoice } from '@learning-hub/core/pages/home-layout'
import { withRoute } from '@/lib/api'
import { requirePrincipal } from '@/lib/auth'
import { pageScope } from '../../pages/route'

export const access = {
  public: false,
  scope: 'workspace-member',
  capability: 'content.read',
} as const

export const GET = withRoute(async (req: Request) => {
  const principal = requirePrincipal(req, { allowMember: true })
  const workspaceId = pageScope(req, 'content.read')
  const url = new URL(req.url)
  const prefs = getHomePrefs(workspaceId, principal.actorId)
  const pages = listStoredPages(workspaceId)
  const live = new Set(pages.map((p) => p.id))
  const todayKey = localDateKey(new Date())
  const daily = pages.find((p) => String(p.properties.daily ?? '') === todayKey) ?? null
  const result = resolveLanding({
    deepLink: url.searchParams.get('deepLink'),
    choice: (prefs?.landing as LandingChoice | null) ?? null,
    lastPageId: url.searchParams.get('lastPageId'),
    dailyPageId: daily?.id ?? null,
    pageExists: (id) => live.has(id),
  })
  return Response.json(result)
})
