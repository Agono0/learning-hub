/**
 * POST /api/sites/:id/pages — replace the include list. The root page is always in; every other
 * page is an explicit tick (SIT-001 rule 1). A page that is not ticked is not published even when
 * an included page links to it.
 */
import { z } from 'zod'
import { listLivePublishedPages, listStoredPages, sitesRepo } from '@learning-hub/db'
import { buildIncludeList, indexRebuiltPayload } from '@learning-hub/core/sites'
import { readJson, withRoute } from '@/lib/api'
import { requirePrincipal } from '@/lib/auth'
import { guardHostedWrite, publishedPageLevel } from '@/server/plan-guard'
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
  const id = siteIdParam(req)
  const site = sitesRepo.getSite(id)
  if (!site) return notFound()
  assertSiteWorkspace(principal, site.workspaceId)
  const body = await readJson(req, bodySchema)
  if (site.publishedAt !== null && site.unpublishedAt === null) {
    // A live site's pages are hosted addresses, so a page the new list adds costs one of the plan's
    // published pages unless it is already counted (inside this site or answering on its own). The
    // include list is built the same way the write builds it, so child expansion is counted too.
    // Checked before the write, so a refusal leaves the list as it was.
    const now = Date.now()
    const held = new Set(sitesRepo.sitePageIds(id))
    const alone = new Set(listLivePublishedPages(site.workspaceId, now).map((row) => row.pageId))
    const pages = listStoredPages(site.workspaceId, false).map((p) => ({
      id: p.id,
      parentId: p.parentId,
      title: p.title,
      position: p.position,
      kind: p.kind,
      deletedAt: p.deletedAt,
      createdAt: p.createdAt,
    }))
    const included = guardSiteError(() =>
      buildIncludeList({ rootPageId: site.rootPageId, pages, ticks: body.pages }),
    )
    const added = included.filter((page) => !held.has(page.pageId) && !alone.has(page.pageId))
    if (added.length > 0)
      guardHostedWrite({
        workspaceId: site.workspaceId,
        limitKey: 'published_pages',
        usage: publishedPageLevel(site.workspaceId, now),
        pending: added.length,
        now: new Date(now).toISOString(),
      })
  }
  return guardSiteError(() => {
    const detail = sitesRepo.setSitePages(id, body.pages)
    // NAV-002 rule 8: the index is rebuilt when a page changes, not on a later sweep.
    const rebuilt = indexRebuiltPayload(id, sitesRepo.siteIndexPages(id).length, Date.now())
    void emitSiteEvent(rebuilt.name, site.workspaceId, rebuilt.data, [new URL(req.url).hostname])
    return Response.json({ site: detail })
  })
})
