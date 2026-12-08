/** GET /api/webhooks/catalog : the events a webhook or automation may subscribe to (WHK-006). */
import { EXCLUDED_EVENT_PREFIXES } from '@learning-hub/core/automations'
import { subscribableEvents } from '@learning-hub/core/webhooks'
import { withRoute } from '@/lib/api'
import { requirePrincipal } from '@/lib/auth'

export const access = { public: false, scope: 'actor', capability: 'webhooks.read' } as const

export const GET = withRoute(async (req: Request) => {
  requirePrincipal(req, { capability: 'webhooks.read' })
  return Response.json({ events: subscribableEvents(), excludedPrefixes: EXCLUDED_EVENT_PREFIXES })
})
