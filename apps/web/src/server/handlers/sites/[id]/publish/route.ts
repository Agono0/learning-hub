/**
 * POST /api/sites/:id/publish — mint the site's address and make it readable (SIT-001, SIT-005).
 * A site that is already live is refused rather than silently re-addressed, because a new address
 * would break every link already shared.
 *
 * Publishing also waits for approvals (spec 09 COL-038 rule 5): when a page in the site carries a
 * review rule that its current version has not satisfied, the publish is refused with the pages
 * that are waiting, and editing stays open. A page with no rule never blocks anything.
 */
import { getStoredPage } from '@learning-hub/db/repos/pages'
import { listLivePublishedPages } from '@learning-hub/db/repos/published-pages'
import { reviewApprovalStatus } from '@learning-hub/db/repos/review-approvals'
import * as siteNavRepo from '@learning-hub/db/repos/site-nav'
import * as sitesRepo from '@learning-hub/db/repos/sites'
import { hashText } from '@learning-hub/core/history/snapshots'
import { indexRebuiltPayload, newPublicId } from '@learning-hub/core/sites'
import { ApiError, withRoute } from '@/lib/api'
import { requireKeyHolds, requirePrincipal } from '@/lib/auth'
import { guardHostedWrite, publishedPageLevel, recordPublishedPageLevel } from '@/server/plan-guard'
import { assertSiteWorkspace, guardSiteError, notFound, siteIdParam } from '../../guard'
import { emitSiteEvent } from '../../events'

export const access = {
  public: false,
  scope: 'workspace-member',
  capability: 'content.edit',
} as const

export const POST = withRoute(async (req: Request) => {
  const principal = requirePrincipal(req)
  requireKeyHolds(principal, 'content.edit')
  const id = siteIdParam(req)
  const site = sitesRepo.getSite(id)
  if (!site) return notFound()
  assertSiteWorkspace(principal, site.workspaceId)
  const detail = guardSiteError(() => sitesRepo.getSiteDetail(id))
  const blocked = detail.pages
    .map((page) => {
      try {
        const hash = hashText(getStoredPage(page.pageId, site.workspaceId).markdown)
        const status = reviewApprovalStatus({ pageId: page.pageId, currentHash: hash })
        if (!status.blocksPublish) return null
        return {
          pageId: page.pageId,
          title: page.title,
          required: status.required,
          approved: status.approved.length,
          unread: false as const,
        }
      } catch {
        // A page whose stored version cannot be read cannot be shown to satisfy its rule. Answering
        // `null` here read as "this page does not block" and published the site without evaluating
        // it, so an unread page blocks and says so.
        return {
          pageId: page.pageId,
          title: page.title,
          required: 0,
          approved: 0,
          unread: true as const,
        }
      }
    })
    .filter(
      (
        page,
      ): page is {
        pageId: string
        title: string
        required: number
        approved: number
        unread: boolean
      } => page !== null,
    )
  if (blocked.length > 0)
    throw new ApiError(409, 'Publishing waits for approval', {
      messageId: 'approvals.publish.blocked',
      pages: blocked,
    })
  // A site is a hosted page that exists (USE-001 rule 8), so it costs one of the plan's published
  // pages, checked before the address is minted so a refusal leaves the site unpublished.
  // Each page the site brings live costs one, unless that page already answers on its own (it is
  // counted once). A site with no pages still costs its one address.
  const liveIds = new Set(
    listLivePublishedPages(site.workspaceId, Date.now()).map((row) => row.pageId),
  )
  const pending =
    detail.pages.length === 0 ? 1 : detail.pages.filter((page) => !liveIds.has(page.pageId)).length
  if (pending > 0)
    guardHostedWrite({
      workspaceId: site.workspaceId,
      limitKey: 'published_pages',
      usage: publishedPageLevel(site.workspaceId, Date.now()),
      pending,
      now: new Date().toISOString(),
    })
  return guardSiteError(() => {
    const bytes = globalThis.crypto.getRandomValues(new Uint8Array(10))
    const published = sitesRepo.publishSite(id, newPublicId(bytes))
    recordPublishedPageLevel(site.workspaceId, Date.now())
    // NAV-002 rules 1 and 8: the index is built at publish, so a page that left the site is gone
    // from results then, not on a later sweep.
    const indexedPages = siteNavRepo.rebuildSearchIndex(id, Date.now())
    const ownHost = new URL(req.url).hostname
    // NAV-002 rule 8: the index is rebuilt at publish, so search answers from the include list
    // that was just made readable, and the editor can show when it last ran.
    const rebuilt = indexRebuiltPayload(id, sitesRepo.siteIndexPages(id).length, Date.now())
    void emitSiteEvent(rebuilt.name, site.workspaceId, rebuilt.data, [ownHost])
    void emitSiteEvent(
      'site.published',
      site.workspaceId,
      { siteId: id, publicId: published.publicId, title: published.title },
      [ownHost],
    )
    return Response.json({
      site: sitesRepo.getSiteDetail(id),
      url: `/s/${published.publicId}`,
      indexedPages,
    })
  })
})
