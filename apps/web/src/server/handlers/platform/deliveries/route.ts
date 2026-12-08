/**
 * /api/platform/deliveries — what the platform server sent, and what happened to it (unit C6,
 * spec PLAT-1774).
 *
 * The ledger is the record of every webhook attempt the digest run made: the subscriber id (never the
 * URL), the attempt number, the status, the verdict the retry policy gave it, and the redacted
 * failure. The push entries are the notification decisions the digest recorded, read from the same
 * append-only log `/notifications` shows.
 */
import { withRoute } from '@/lib/api'
import { requirePrincipal } from '@/lib/auth'
import { readLedger, dueRetries } from '@/server/platform/ledger'
import { recentDigestNotifications } from '@/server/platform/digest-run'
import { endpointLogPrefix } from '@learning-hub/core/platform-server/push'
import { listPushSubscriptions } from '@learning-hub/db/repos/reminders'

export const access = { public: false, scope: 'actor', capability: 'settings.workspace' } as const

export const GET = withRoute(async (req: Request) => {
  // Owner-only, not member: this describes the whole process rather than one workspace,
  // so a member session has no business reading it.
  requirePrincipal(req, { capability: 'settings.workspace' })
  const records = await readLedger()
  const now = Date.now()
  let endpoints: string[] = []
  try {
    endpoints = listPushSubscriptions().map((subscription) =>
      endpointLogPrefix(subscription.endpoint),
    )
  } catch {
    endpoints = []
  }
  return Response.json({
    ok: true,
    generatedAt: new Date(now).toISOString(),
    records: records.slice(-100).reverse(),
    dueRetries: dueRetries(records, now).map((record) => record.target),
    push: {
      devices: endpoints.length,
      endpoints,
      notifications: recentDigestNotifications(20),
    },
  })
})
