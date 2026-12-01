/**
 * POST /api/sites/:id/pages — replace the include list. The root page is always in; every other
 * page is an explicit tick (SIT-001 rule 1). A page that is not ticked is not published even when
 * an included page links to it.
 */
import { z } from 'zod'
import { sitesRepo } from '@learning-hub/db'
import { readJson, withRoute } from '@/lib/api'
import { requirePrincipal } from '@/lib/auth'
import { assertSiteWorkspace, guardSiteError, notFound, siteIdParam } from '../guard'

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
  const { id } = siteIdParam(req)
  const site = sitesRepo.getSite(id)
  if (!site) return notFound()
  assertSiteWorkspace(principal, site.workspaceId)
  const body = await readJson(req, bodySchema)
  return guardSiteError(() => Response.json({ site: sitesRepo.setSitePages(id, body.pages) }))
})
