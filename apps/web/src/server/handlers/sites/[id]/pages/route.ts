/**
 * POST /api/sites/:id/pages — replace the include list. The root page is always in; every other
 * page is an explicit tick (SIT-001 rule 1). A page that is not ticked is not published even when
 * an included page links to it.
 */
import { z } from 'zod'
import * as siteNavRepo from '@learning-hub/db/repos/site-nav'
import * as sitesRepo from '@learning-hub/db/repos/sites'
import { indexRebuiltPayload } from '@learning-hub/core/sites'
import { readJson, withRoute } from '@/lib/api'
import { requireKeyHolds, requirePrincipal } from '@/lib/auth'
import { assertSiteWorkspace, guardSiteError, notFound, siteIdParam } from '../../guard'
import { emitSiteEvent } from '../../events'

const bodySchema = z.object({
  pages: z
    .array(
      z.object({
        pageId: z.string().trim().min(1).max(200),
        includeChildren: z.boolean().default(false),
      }),
    )
    .max(500),
})

export const POST = withRoute(async (req: Request) => {
  const principal = requirePrincipal(req)
  requireKeyHolds(principal, 'content.edit')
  const id = siteIdParam(req)
  const site = sitesRepo.getSite(id)
  if (!site) return notFound()
  assertSiteWorkspace(principal, site.workspaceId)
  const body = await readJson(req, bodySchema)
  return guardSiteError(() => {
    const detail = sitesRepo.setSitePages(id, body.pages)
    // NAV-002 rule 8: the index is rebuilt when the include list changes, not on a later sweep.
    // It has to happen here: the public page route reads the index and does not refresh it, so a
    // page that left the site kept its index row - and kept the search box offered - until the next
    // publish or search refreshed it.
    siteNavRepo.rebuildSearchIndex(id, Date.now())
    const rebuilt = indexRebuiltPayload(id, sitesRepo.siteIndexPages(id).length, Date.now())
    void emitSiteEvent(rebuilt.name, site.workspaceId, rebuilt.data, [new URL(req.url).hostname])
    return Response.json({ site: detail })
  })
})
