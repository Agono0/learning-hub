/**
 * /api/notifications/log — append-only delivery ledger.
 *
 * GET: history feed for the Notification Center (delivered AND suppressed,
 * newest first). POST: record one delivery decision (the pure policy in
 * `@learning-hub/core/notification-center` decided; the client reports the
 * outcome). The ledger is append-only — there is no update/delete path.
 *
 * Every row carries its reason because it carries its decision, and the
 * delivery record built here is the one the rest of the app reads: the POST
 * answers with the outcome, the reason code and the words in both languages,
 * so a caller never re-derives a reason from a decision, and the GET answers
 * with the counts the delivery promise depends on.
 */
import { queryLimit } from '@/lib/query-params'
import { notificationLogEntrySchema } from '@learning-hub/core/notification-center'
import { countView, dayBoundaryLine } from '@learning-hub/core/observability/counts'
import { DELIVERY_REASONS, REASON_WORDS } from '@learning-hub/core/observability/reasons'
import { recordEvent } from '@learning-hub/core/observability/events'
import { reasonWords, recordDelivery } from '@learning-hub/core/observability/reasons'
import { listNotificationLog, logNotification } from '@learning-hub/db'
import { readJson, withRoute } from '@/lib/api'
import { requirePrincipal } from '@/lib/auth'

export const GET = withRoute(async (req: Request) => {
  requirePrincipal(req)
  const url = new URL(req.url)
  const limit = queryLimit(url.searchParams, 50, 200)
  const entries = listNotificationLog(limit)
  const asOf = new Date().toISOString()
  const delivered = entries.filter((entry) => entry.decision === 'deliver').length
  const suppressed = entries.length - delivered
  return Response.json({
    ok: true,
    entries,
    reasons: {
      en: Object.fromEntries(DELIVERY_REASONS.map((r) => [r, REASON_WORDS[r].en])),
      ar: Object.fromEntries(DELIVERY_REASONS.map((r) => [r, REASON_WORDS[r].ar])),
    },
    counts: {
      delivered: countView(
        { key: 'delivered', count: delivered, computedAt: asOf },
        { total: entries.length, now: asOf },
      ),
      suppressed: countView(
        { key: 'suppressed', count: suppressed, computedAt: asOf },
        { total: entries.length, now: asOf },
      ),
      boundary: dayBoundaryLine(),
    },
  })
})

export const POST = withRoute(async (req: Request) => {
  requirePrincipal(req)
  const body = await readJson(req, notificationLogEntrySchema)
  const record = recordDelivery({
    deliveryId: `${body.channel}:${body.createdAt}`,
    decision: body.decision,
  })
  // The event carries the decision and its reason, never the notification's own words: the
  // registry fixes its three fields, so a title or a body cannot reach it.
  const event = recordEvent({
    name: 'notification.delivery.decided',
    at: body.createdAt,
    fields: { deliveryId: record.deliveryId, reason: record.reason, channel: body.channel },
  })
  logNotification(body)
  return Response.json({
    ok: true,
    outcome: record.outcome,
    reason: record.reason,
    words: { en: reasonWords(record, 'en'), ar: reasonWords(record, 'ar') },
    event,
  })
})
