/**
 * GET/DELETE/POST /api/sites/:id/redirects — the redirect list (spec 14.11 NAV-003).
 *
 * A rename creates its redirect automatically elsewhere; this route is what makes the list
 * visible and deletable, and what lets a page rename record its old path when the caller knows it.
 * Every write goes through `planRename`, so a stored list is always one hop.
 */
import * as siteNavRepo from '@learning-hub/db/repos/site-nav'
import * as sitesRepo from '@learning-hub/db/repos/sites'
import { z } from 'zod'
import { withRoute, readJson } from '@/lib/api'
import { requireKeyHolds, requirePrincipal } from '@/lib/auth'
import { assertSiteWorkspace, guardSiteError, notFound, siteIdParam } from '../../guard'
import { emitSiteEvent } from '../../events'

export const access = {
  public: false,
  scope: 'workspace-member',
  capabilities: ['content.delete', 'content.edit', 'content.read'],
} as const

const redirectSchema = z
  .object({
    fromPath: z.string().optional(),
    toPath: z.string().optional(),
    reason: z.string().optional(),
  })
  .passthrough()

export const GET = withRoute(async (req: Request) => {
  const principal = requirePrincipal(req)
  requireKeyHolds(principal, 'content.read')
  const id = siteIdParam(req)
  const site = sitesRepo.getSite(id)
  if (!site) return notFound()
  assertSiteWorkspace(principal, site.workspaceId)
  return Response.json({ redirects: siteNavRepo.listRedirects(id) })
})

export const POST = withRoute(async (req: Request) => {
  const principal = requirePrincipal(req)
  requireKeyHolds(principal, 'content.edit')
  const id = siteIdParam(req)
  const site = sitesRepo.getSite(id)
  if (!site) return notFound()
  assertSiteWorkspace(principal, site.workspaceId)
  const body = await readJson(req, redirectSchema)
  return guardSiteError(() => {
    const redirects = siteNavRepo.renameSitePath(id, {
      fromPath: body.fromPath ?? '',
      toPath: body.toPath ?? '',
      now: Date.now(),
      reason: body.reason ?? 'manual',
    })
    void emitSiteEvent(
      'site.redirect.created',
      site.workspaceId,
      { siteId: id, fromPath: body.fromPath ?? '', toPath: body.toPath ?? '' },
      [new URL(req.url).hostname],
    )
    return Response.json({ redirects })
  })
})

export const DELETE = withRoute(async (req: Request) => {
  const principal = requirePrincipal(req)
  requireKeyHolds(principal, 'content.delete')
  const id = siteIdParam(req)
  const site = sitesRepo.getSite(id)
  if (!site) return notFound()
  assertSiteWorkspace(principal, site.workspaceId)
  const from = new URL(req.url).searchParams.get('from') ?? ''
  const removed = siteNavRepo.deleteRedirect(id, from.replace(/^\/+/, '').replace(/\/+$/, ''))
  if (!removed) return notFound()
  return Response.json({ ok: true })
})
