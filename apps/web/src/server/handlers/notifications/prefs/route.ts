/**
 * /api/notifications/prefs — the user-managed delivery policy.
 *
 * GET returns the effective policy merged with catalog defaults plus the
 * channel catalog (so the UI never hard-codes channel copy). PUT replaces the
 * policy wholesale (client renders the full editor state); the core parser
 * re-validates and drops unknown channel ids, so stale clients can never
 * corrupt the stored policy.
 */
import {
  defaultNotificationPrefs,
  localDayBoundsIso,
  notificationPrefsSchema,
  NOTIFICATION_CHANNELS,
} from '@learning-hub/core/notification-center'
import {
  DELIVERY_REASONS,
  REASON_WORDS,
  type DeliveryReason,
} from '@learning-hub/core/observability/reasons'
import {
  countNotificationsOnDay,
  getNotificationPrefs,
  updateNotificationPrefs,
} from '@learning-hub/db'
import { readJson, withRoute, tzOffsetFromQuery } from '@/lib/api'
import { requirePrincipal } from '@/lib/auth'

/** Every reason code with its words, in one language. `delivery-error` has no row yet and is included. */
function reasonMap(language: 'en' | 'ar'): Record<DeliveryReason, string> {
  const map = {} as Record<DeliveryReason, string>
  for (const reason of DELIVERY_REASONS) map[reason] = REASON_WORDS[reason][language]
  return map
}

export const GET = withRoute(async (req: Request) => {
  requirePrincipal(req)
  const prefs = getNotificationPrefs()
  // The daily-cap counter uses the CLIENT's calendar day (its tz offset), so
  // "8 notifications today" always matches what the user experiences.
  const bounds = localDayBoundsIso(tzOffsetFromQuery(req))
  const deliveredToday = countNotificationsOnDay(bounds.dayStartIso, bounds.dayEndIso)
  return Response.json({
    ok: true,
    prefs,
    defaults: defaultNotificationPrefs(),
    channels: NOTIFICATION_CHANNELS,
    // The same words the history feed shows, in both app languages, keyed by the ledger's
    // decision codes. One source for the two surfaces, so a reason cannot read two ways.
    decisionReasons: reasonMap('en'),
    decisionReasonsAr: reasonMap('ar'),
    deliveredToday,
  })
})

export const PUT = withRoute(async (req: Request) => {
  requirePrincipal(req)
  const body = await readJson(req, notificationPrefsSchema)
  const prefs = updateNotificationPrefs(body)
  return Response.json({ ok: true, prefs })
})
