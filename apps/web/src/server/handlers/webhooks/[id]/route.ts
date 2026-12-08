/** /api/webhooks/:id?workspaceId= : read, change (url, events, enable, threshold) or delete. */
import { z } from 'zod'
import * as webhooksRepo from '@learning-hub/db/repos/webhooks'
import { ApiError, readJson, readQuery, withRoute } from '@/lib/api'
import { requirePrincipal } from '@/lib/auth'
import { requireSessionOnly } from '@/server/handlers/api-keys/_session'
import { requireEndpointWorkspace } from '../_seat'
import { l7Guard } from '../../l7-errors'

export const access = {
  public: false,
  scope: 'workspace-member',
  capabilities: ['webhooks.read', 'webhooks.write'],
} as const

type Ctx = { params: Promise<{ id: string }> }
const querySchema = z.object({ workspaceId: z.string().trim().min(1).max(200) })
const patchSchema = z.object({
  workspaceId: z.string().trim().min(1).max(200),
  url: z.string().max(2000).optional(),
  events: z.array(z.string().max(100)).max(50).optional(),
  enabled: z.boolean().optional(),
  failureThreshold: z.number().int().min(1).max(20).nullable().optional(),
})

export const GET = withRoute(async (req: Request, ctx: Ctx) => {
  const principal = requirePrincipal(req, { capability: 'webhooks.read' })
  const { id } = await ctx.params
  const { workspaceId } = readQuery(req, querySchema)
  requireEndpointWorkspace(principal, workspaceId)
  const endpoint = webhooksRepo.getEndpoint(id, workspaceId)
  if (!endpoint) throw new ApiError(404, 'Endpoint not found')
  return Response.json({ endpoint })
})

export const PATCH = withRoute(async (req: Request, ctx: Ctx) => {
  const principal = requirePrincipal(req, { capability: 'webhooks.write' })
  const { id } = await ctx.params
  const { workspaceId, ...patch } = await readJson(req, patchSchema)
  requireEndpointWorkspace(principal, workspaceId)
  const endpoint = l7Guard(() =>
    webhooksRepo.updateEndpoint(id, workspaceId, {
      ...patch,
      ownHosts: [new URL(req.url).hostname],
    }),
  )
  if (!endpoint) throw new ApiError(404, 'Endpoint not found')
  return Response.json({ endpoint })
})

export const DELETE = withRoute(async (req: Request, ctx: Ctx) => {
  // Deletion also erases delivery history, so configuration-write scope is insufficient.
  const principal = requireSessionOnly(req, {
    capability: 'webhooks.write',
    message: 'Deleting a webhook is not a key action',
  })
  const { id } = await ctx.params
  const { workspaceId } = readQuery(req, querySchema)
  requireEndpointWorkspace(principal, workspaceId)
  if (!webhooksRepo.deleteEndpoint(id, workspaceId)) throw new ApiError(404, 'Endpoint not found')
  return Response.json({ deleted: true })
})
