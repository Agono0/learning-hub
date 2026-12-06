/**
 * POST /api/pages/[id]/link-access/revoke?workspaceId= — revoke the link by giving it a new
 * address, so the old URL stops opening the page (PGS-322). The state and level stay.
 */
import { getPagePermissionSettings, rotatePageLink } from '@learning-hub/db/repos/page-permissions'
import { withRoute } from '@/lib/api'
import { requirePrincipal } from '@/lib/auth'
import {
  conflict,
  pageAction,
  pageScope,
  routeId,
  scopedPage,
  type IdContext,
} from '../../../_collab'

export const POST = withRoute(async (req: Request, ctx: IdContext) => {
  requirePrincipal(req)
  const pageId = await routeId(ctx)
  const workspaceId = pageScope(req, 'sharing.invite')
  return pageAction(() => {
    scopedPage(pageId, workspaceId)
    const settings = getPagePermissionSettings(pageId)
    if (settings.linkState === 'off') conflict('share.link.state-unavailable')
    const saved = rotatePageLink({ pageId, address: globalThis.crypto.randomUUID() })
    return Response.json({
      link: { state: saved.linkState, level: saved.linkLevel, address: saved.linkAddress },
    })
  })
})
