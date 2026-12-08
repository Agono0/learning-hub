/**
 * GET /api/sites?workspaceId= — the workspace's sites with their state.
 * POST /api/sites — create a draft site rooted at one page (spec 14.4 SIT-001). Nothing is
 * readable until it is published, so a create is never a disclosure.
 */
import { z } from 'zod'
import * as sitesRepo from '@learning-hub/db/repos/sites'
import { ApiError, readJson, readQuery, withRoute } from '@/lib/api'
import { requireKeyHolds, requirePrincipal } from '@/lib/auth'
import { guardSiteError } from './guard'

export const access = {
  public: false,
  scope: 'actor',
  capabilities: ['content.create', 'content.read'],
} as const

const querySchema = z.object({ workspaceId: z.string().trim().min(1).max(200).optional() })

const createSchema = z.object({
  workspaceId: z.string().trim().min(1).max(200).optional(),
  rootPageId: z.string().trim().min(1).max(200),
  title: z.string().trim().min(1).max(200),
  description: z.string().max(300).optional(),
  mode: z.enum(['view', 'play', 'edit']).optional(),
  wiki: z.boolean().optional(),
})

export const GET = withRoute(async (req: Request) => {
  const principal = requirePrincipal(req)
  requireKeyHolds(principal, 'content.read')
  const { workspaceId } = readQuery(req, querySchema)
  const workspace = principal.workspaceId ?? workspaceId
  if (!workspace) throw new ApiError(400, 'A workspace is required')
  return Response.json({ sites: sitesRepo.listSites(workspace) })
})

export const POST = withRoute(async (req: Request) => {
  const principal = requirePrincipal(req)
  requireKeyHolds(principal, 'content.create')
  const body = await readJson(req, createSchema)
  const workspace = principal.workspaceId ?? body.workspaceId
  if (!workspace) throw new ApiError(400, 'A workspace is required')
  return guardSiteError(() => {
    const site = sitesRepo.createSite({
      workspaceId: workspace,
      rootPageId: body.rootPageId,
      title: body.title,
      ...(body.description !== undefined ? { description: body.description } : {}),
      ...(body.mode !== undefined ? { mode: body.mode } : {}),
      ...(body.wiki !== undefined ? { wiki: body.wiki } : {}),
      actorId: principal.actorId,
    })
    return Response.json({ site: sitesRepo.getSiteDetail(site.id) }, { status: 201 })
  })
})
