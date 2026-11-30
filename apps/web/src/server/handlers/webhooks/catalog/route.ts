/** GET /api/webhooks/catalog : the events a webhook or automation may subscribe to (WHK-006). */
import { EXCLUDED_EVENT_PREFIXES } from '@learning-hub/core/automations'
import { subscribableEvents } from '@learning-hub/core/webhooks'
import { withRoute } from '@/lib/api'

export const GET = withRoute(async () =>
  Response.json({ events: subscribableEvents(), excludedPrefixes: EXCLUDED_EVENT_PREFIXES }),
)
