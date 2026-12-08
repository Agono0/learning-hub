/**
 * /api/webhooks?workspaceId= : GET lists endpoints (never with a secret), POST creates one
 * and returns the secret ONCE in `secret` (WHK-001 rules 1 to 5, 9, 10).
 */
import { z } from 'zod'
import { manageHealth, orderForManage } from '@learning-hub/core/webhooks'
import * as webhooksRepo from '@learning-hub/db/repos/webhooks'
import { readJson, readQuery, withRoute } from '@/lib/api'
import { requirePrincipal, requireSeat } from '@/lib/auth'
import { l7Guard } from '../l7-errors'

export const access = {
  public: false,
  scope: 'workspace-member',
  capabilities: ['webhooks.read', 'webhooks.write'],
} as const

const querySchema = z.object({ workspaceId: z.string().trim().min(1).max(200) })
const postSchema = z.object({
  workspaceId: z.string().trim().min(1).max(200),
  url: z.string().max(2000),
  events: z.array(z.string().max(100)).max(50),
  allowLoopback: z.boolean().optional(),
})

export const GET = withRoute(async (req: Request) => {
  const principal = requirePrincipal(req, { capability: 'webhooks.read' })
  const { workspaceId } = readQuery(req, querySchema)
  requireSeat(principal, workspaceId)
  // Failing and dead-lettered endpoints sort first, each with its derived health, so the
  // subscriptions screen shows what needs attention on top (WMG-001 rules 1 to 3).
  const endpoints = orderForManage(webhooksRepo.listEndpoints(workspaceId)).map((e) => ({
    ...e,
    health: manageHealth(e),
  }))
  return Response.json({ endpoints })
})

export const POST = withRoute(async (req: Request) => {
  const principal = requirePrincipal(req, { capability: 'webhooks.write' })
  const body = await readJson(req, postSchema)
  requireSeat(principal, body.workspaceId)
  // Our own public host is refused so an endpoint cannot loop through our API (rule 10).
  const ownHost = new URL(req.url).hostname
  const out = l7Guard(() =>
    webhooksRepo.createEndpoint({
      workspaceId: body.workspaceId,
      url: body.url,
      events: body.events,
      ownHosts: [ownHost],
      // Loopback is only honoured outside production (the owner opts in for local testing).
      allowLoopback: body.allowLoopback === true && process.env['NODE_ENV'] !== 'production',
    }),
  )
  return Response.json(out, { status: 201 })
})
