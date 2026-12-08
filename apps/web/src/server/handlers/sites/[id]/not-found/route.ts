/**
 * GET/PATCH /api/sites/:id/not-found — the text a missing path shows (spec 14.11 NAV-004).
 *
 * The status stays 404 whatever the text says; this route only owns the words, so an unpublished
 * page and a forbidden one keep answering with the same body as a missing one.
 */
import * as siteNavRepo from '@learning-hub/db/repos/site-nav'
import * as sitesRepo from '@learning-hub/db/repos/sites'
import { z } from 'zod'
import { withRoute, readJson } from '@/lib/api'
import { requireKeyHolds, requirePrincipal } from '@/lib/auth'
import { assertSiteWorkspace, notFound, siteIdParam } from '../../guard'

export const access = {
  public: false,
  scope: 'workspace-member',
  capabilities: ['content.edit', 'content.read'],
} as const

export const GET = withRoute(async (req: Request) => {
  const principal = requirePrincipal(req)
  requireKeyHolds(principal, 'content.read')
  const id = siteIdParam(req)
  const site = sitesRepo.getSite(id)
  if (!site) return notFound()
  assertSiteWorkspace(principal, site.workspaceId)
  return Response.json({ body: siteNavRepo.readNotFoundText(id) })
})

export const PATCH = withRoute(async (req: Request) => {
  const principal = requirePrincipal(req)
  requireKeyHolds(principal, 'content.edit')
  const id = siteIdParam(req)
  const site = sitesRepo.getSite(id)
  if (!site) return notFound()
  assertSiteWorkspace(principal, site.workspaceId)
  const body = await readJson(req, z.object({ body: z.string().optional() }).passthrough())
  const text = (body.body ?? '').slice(0, 4000)
  siteNavRepo.setNotFoundText(id, text, Date.now())
  return Response.json({ body: text })
})
