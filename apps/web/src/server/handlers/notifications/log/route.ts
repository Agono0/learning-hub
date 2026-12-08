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
import {
  NOTIFICATION_CATEGORIES,
  NOTIFICATION_CHANNELS,
  notificationLogEntrySchema,
  type NotificationCategory,
} from '@learning-hub/core/notification-center'
import {
  MIN_RATE_SAMPLE,
  PROMISES,
  countView,
  dayBoundaryLine,
} from '@learning-hub/core/observability/counts'
import { recordEvent } from '@learning-hub/core/observability/events'
import {
  DELIVERY_REASONS,
  REASON_WORDS,
  reasonWords,
  recordDelivery,
} from '@learning-hub/core/observability/reasons'
import { listNotificationLog, logNotification } from '@learning-hub/db/repos/notification-center'
import { readJson, withRoute } from '@/lib/api'
import { requirePrincipal } from '@/lib/auth'

export const access = {
  public: false,
  scope: 'actor',
  capabilities: ['content.edit', 'content.read'],
} as const

export const GET = withRoute(async (req: Request) => {
  requirePrincipal(req, { capability: 'content.read' })
  const url = new URL(req.url)
  const limit = queryLimit(url.searchParams, 50, 200)
  const category = url.searchParams.get('category')
  const channels =
    category !== null && (NOTIFICATION_CATEGORIES as readonly string[]).includes(category)
      ? Object.values(NOTIFICATION_CHANNELS)
          .filter((def) => def.category === (category as NotificationCategory))
          .map((def) => def.id)
      : undefined
  const entries = listNotificationLog(limit, undefined, channels)
  const asOf = new Date().toISOString()
  const delivered = entries.filter((entry) => entry.decision === 'deliver').length
  const suppressed = entries.length - delivered
  const promise = PROMISES.find((candidate) => candidate.key === 'notification-delivery')
  const countFor = (key: string): number => {
    if (key === 'attempted' || key === 'decided') return entries.length
    if (key === 'delivered') return delivered
    if (key === 'suppressed') return suppressed
    return 0
  }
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
      // The counts come from the promise the feature made, not from a list typed here, so a
      // promise that gains a count cannot leave this view behind.
      promise: promise ?? null,
      byKey: Object.fromEntries(
        (promise?.counts ?? []).map((key) => [
          key,
          countView(
            { key, count: countFor(key), computedAt: asOf },
            { total: entries.length, now: asOf },
          ),
        ]),
      ),
      sampleMinimum: MIN_RATE_SAMPLE,
    },
  })
})

export const POST = withRoute(async (req: Request) => {
  requirePrincipal(req, { capability: 'content.edit' })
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
