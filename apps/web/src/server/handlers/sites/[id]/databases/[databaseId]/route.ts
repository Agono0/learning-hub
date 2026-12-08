/**
 * PATCH /api/sites/:id/databases/:databaseId — publish one database through the site: the view
 * and the ticked columns (SIT-003). DELETE takes the table off the site; the page itself stays.
 */
import { z } from 'zod'
import * as sitesRepo from '@learning-hub/db/repos/sites'
import { SITE_DATABASE_LIMITS } from '@learning-hub/core/sites'
import { readJson, withRoute } from '@/lib/api'
import { requireKeyHolds, requirePrincipal } from '@/lib/auth'
import { assertSiteWorkspace, guardSiteError, notFound } from '../../../guard'
import { emitSiteEvent } from '../../../events'

export const access = {
  public: false,
  scope: 'workspace-member',
  capabilities: ['content.delete', 'content.edit'],
} as const

const patchSchema = z.object({
  viewId: z.string().trim().min(1).max(200),
  columns: z.array(z.string().trim().min(1).max(200)).max(SITE_DATABASE_LIMITS.columns),
  maxRows: z.number().int().min(1).max(SITE_DATABASE_LIMITS.maxRows).optional(),
})

function params(req: Request): { id: string; databaseId: string } {
  const segments = new URL(req.url).pathname.split('/').filter(Boolean)
  return {
    id: decodeURIComponent(segments[segments.indexOf('sites') + 1] ?? ''),
    databaseId: decodeURIComponent(segments[segments.indexOf('databases') + 1] ?? ''),
  }
}

export const PATCH = withRoute(async (req: Request) => {
  const principal = requirePrincipal(req)
  requireKeyHolds(principal, 'content.edit')
  const { id, databaseId } = params(req)
  const site = sitesRepo.getSite(id)
  if (!site) return notFound()
  assertSiteWorkspace(principal, site.workspaceId)
  const body = await readJson(req, patchSchema)
  return guardSiteError(() => {
    sitesRepo.setSiteDatabase(id, {
      databaseId,
      viewId: body.viewId,
      columns: body.columns,
      ...(body.maxRows !== undefined ? { maxRows: body.maxRows } : {}),
    })
    const ownHost = new URL(req.url).hostname
    void emitSiteEvent(
      'site.database.published',
      site.workspaceId,
      { siteId: id, databaseId, viewId: body.viewId, columns: body.columns.length },
      [ownHost],
    )
    return Response.json({ site: sitesRepo.getSiteDetail(id) })
  })
})

export const DELETE = withRoute(async (req: Request) => {
  const principal = requirePrincipal(req)
  requireKeyHolds(principal, 'content.delete')
  const { id, databaseId } = params(req)
  const site = sitesRepo.getSite(id)
  if (!site) return notFound()
  assertSiteWorkspace(principal, site.workspaceId)
  return guardSiteError(() => {
    sitesRepo.removeSiteDatabase(id, databaseId)
    const ownHost = new URL(req.url).hostname
    void emitSiteEvent('site.database.unpublished', site.workspaceId, { siteId: id, databaseId }, [
      ownHost,
    ])
    return Response.json({ site: sitesRepo.getSiteDetail(id) })
  })
})
