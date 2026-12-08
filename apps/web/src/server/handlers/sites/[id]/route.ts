/**
 * GET /api/sites/:id — the site with its include list and the pages the tree grew since the last
 * publish. PATCH — title, description, mode, indexing, wiki flag, theme and the editor list
 * (SIT-002 rule 6: edit access is named accounts, never the link). DELETE — soft delete, which
 * also drops the address so a deleted site stops resolving.
 */
import { DEFAULT_REVIEW_INTERVAL_DAYS, pagesNeedingReview } from '@learning-hub/core/sites'
import { z } from 'zod'
import * as siteNavRepo from '@learning-hub/db/repos/site-nav'
import * as sitesRepo from '@learning-hub/db/repos/sites'
import { readJson, withRoute } from '@/lib/api'
import { requireKeyHolds, requirePrincipal } from '@/lib/auth'
import { assertSiteWorkspace, guardSiteError, notFound, siteIdParam } from '../guard'
import { changeSiteMode } from '../mode-change'

export const access = {
  public: false,
  scope: 'workspace-member',
  capabilities: ['content.delete', 'content.edit', 'content.read'],
} as const

const patchSchema = z.object({
  title: z.string().trim().min(1).max(200).optional(),
  description: z.string().max(300).optional(),
  mode: z.enum(['view', 'play', 'edit']).optional(),
  // Needed to switch from edit to view (SIT-002 rule 5), same as PATCH /api/sites/:id/mode.
  confirmSwitchToView: z.boolean().optional(),
  indexable: z.boolean().optional(),
  wiki: z.boolean().optional(),
  theme: z.record(z.string(), z.unknown()).nullable().optional(),
  editors: z.array(z.string().trim().min(1).max(200)).max(100).optional(),
  // SIT-004 rule 5: bare hostnames of the embeds the owner allows; anything else stays blocked.
  embedDomains: z.array(z.string().trim().min(1).max(200)).max(100).nullable().optional(),
})

export const GET = withRoute(async (req: Request) => {
  const principal = requirePrincipal(req)
  requireKeyHolds(principal, 'content.read')
  const id = siteIdParam(req)
  const site = sitesRepo.getSite(id)
  if (!site) return notFound()
  assertSiteWorkspace(principal, site.workspaceId)
  // Rule 8: what the index holds and when it last read the pages, so the editor can state it
  // without a second round trip. Additive: `site` keeps its shape for every existing reader.
  // SIT-008: the pages whose check is owed, oldest first, so the owner sees the same queue the
  // reader's badge already reflects instead of pressing "checked" without knowing what is owed.
  const marks = sitesRepo.siteReviewMarks(id)
  const byPage = new Map(marks.map((mark) => [mark.pageId, mark]))
  const review = pagesNeedingReview(
    marks.map((mark) => ({ pageId: mark.pageId, mark })),
    Date.now(),
  ).map((row) => {
    const mark = byPage.get(row.pageId)
    return {
      ...row,
      title: mark?.title ?? '',
      intervalDays: mark?.intervalDays ?? DEFAULT_REVIEW_INTERVAL_DAYS,
    }
  })
  return Response.json({
    site: sitesRepo.getSiteDetail(id),
    index: siteNavRepo.siteIndexSummary(id),
    review,
  })
})

export const PATCH = withRoute(async (req: Request) => {
  const principal = requirePrincipal(req)
  requireKeyHolds(principal, 'content.edit')
  const id = siteIdParam(req)
  const site = sitesRepo.getSite(id)
  if (!site) return notFound()
  assertSiteWorkspace(principal, site.workspaceId)
  const body = await readJson(req, patchSchema)
  return guardSiteError(() => {
    const { editors, mode, confirmSwitchToView, ...patch } = body
    // The mode goes through the one mode change: its audit row and its event.
    if (mode !== undefined)
      changeSiteMode({
        req,
        principal,
        siteId: id,
        workspaceId: site.workspaceId,
        currentMode: site.mode,
        mode,
        confirmSwitchToView: confirmSwitchToView === true,
      })
    if (Object.keys(patch).length > 0) sitesRepo.updateSite(id, patch)
    if (editors !== undefined) sitesRepo.setSiteEditors(id, editors)
    return Response.json({ site: sitesRepo.getSiteDetail(id) })
  })
})

export const DELETE = withRoute(async (req: Request) => {
  const principal = requirePrincipal(req)
  requireKeyHolds(principal, 'content.delete')
  const id = siteIdParam(req)
  const site = sitesRepo.getSite(id)
  if (!site) return notFound()
  assertSiteWorkspace(principal, site.workspaceId)
  sitesRepo.deleteSite(id)
  return Response.json({ ok: true })
})
