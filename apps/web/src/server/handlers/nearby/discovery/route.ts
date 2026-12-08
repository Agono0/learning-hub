/**
 * /api/nearby/discovery (spec 26 DISC-001, DISC-004, DISC-010).
 *
 * GET                                    what discovery is doing and who it has found.
 * POST { action: 'start', instanceName } starts a scan; a running scan restarts, never stacks.
 * POST { action: 'stop' }                stops scanning and closes the multicast socket.
 *
 * The sheet drives this while it is open: one scan on open, a poll for the list, a stop on close.
 * Advertising is not offered here, because announcing needs a listener port that exists
 * (DISC-009 rule 5) and no route starts one yet.
 */
import { z } from 'zod'
import { ApiError, readJson, withRoute } from '@/lib/api'
import { requireOwnerPrincipal } from '../access'
import { discoveryService } from '@/server/nearby/discovery-singleton'

export const access = {
  public: false,
  scope: 'actor',
  capabilities: ['content.edit', 'content.read'],
} as const

const startSchema = z.object({
  action: z.literal('start'),
  /** The name other devices would see; the user's own setting, capped by DISC-003. */
  instanceName: z.string().max(30).default('this device'),
})

const stopSchema = z.object({ action: z.literal('stop') })

const bodySchema = z.discriminatedUnion('action', [startSchema, stopSchema])

export const GET = withRoute(async (req: Request) => {
  requireOwnerPrincipal(req, { capability: 'content.read' })
  return Response.json({ ok: true, discovery: discoveryService.view() })
})

export const POST = withRoute(async (req: Request) => {
  requireOwnerPrincipal(req, { capability: 'content.edit' })
  const body = await readJson(req, bodySchema)
  if (body.action === 'start') {
    const discovery = await discoveryService.start(body.instanceName)
    if (discovery.state === 'error') {
      throw new ApiError(503, discovery.error ?? 'discovery could not start on this device')
    }
    return Response.json({ ok: true, discovery })
  }
  return Response.json({ ok: true, discovery: discoveryService.stop() })
})
