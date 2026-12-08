/**
 * PATCH /api/sites/:id/mode — set the site's one access mode (spec 14.4 SIT-002).
 *
 * Body: `{ mode: 'view' | 'play' | 'edit', confirmSwitchToView?: boolean }`. A switch from edit to
 * view needs `confirmSwitchToView: true`, because writes stop at once (rule 5); without it the
 * answer is 409 `confirm_required` and nothing changes. The audit row and the mode write commit
 * together, and `site.mode.changed` carries the two modes and never the editor list.
 */
import { z } from 'zod'
import * as sitesRepo from '@learning-hub/db/repos/sites'
import { readJson, withRoute } from '@/lib/api'
import { requireKeyHolds, requirePrincipal } from '@/lib/auth'
import { assertSiteWorkspace, guardSiteError, notFound, siteIdParam } from '../../guard'
import { changeSiteMode } from '../../mode-change'

export const access = {
  public: false,
  scope: 'workspace-member',
  capability: 'content.edit',
} as const

const bodySchema = z
  .object({
    mode: z.enum(['view', 'play', 'edit']),
    confirmSwitchToView: z.boolean().optional(),
  })
  .strict()

export const PATCH = withRoute(async (req: Request) => {
  const principal = requirePrincipal(req)
  requireKeyHolds(principal, 'content.edit')
  const id = siteIdParam(req)
  const site = sitesRepo.getSite(id)
  if (!site) return notFound()
  assertSiteWorkspace(principal, site.workspaceId)
  const body = await readJson(req, bodySchema)
  return guardSiteError(() => {
    const { changed } = changeSiteMode({
      req,
      principal,
      siteId: id,
      workspaceId: site.workspaceId,
      currentMode: site.mode,
      mode: body.mode,
      confirmSwitchToView: body.confirmSwitchToView === true,
    })
    return Response.json({ site: sitesRepo.getSiteDetail(id), changed })
  })
})
