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
} from '@learning-hub/db/repos/notification-center'
import { z } from 'zod'
import { readJson, withRoute, tzOffsetFromQuery } from '@/lib/api'
import { digestStatus, runDigest } from '@/server/digest-run'
import { pageScope } from '../../pages/_collab'
import { requireKeyHolds, requirePrincipal } from '@/lib/auth'

export const access = {
  public: false,
  scope: 'workspace-member',
  capabilities: ['content.edit', 'content.read'],
} as const

/** Every reason code with its words, in one language. `delivery-error` has no row yet and is included. */
function reasonMap(language: 'en' | 'ar'): Record<DeliveryReason, string> {
  const map = {} as Record<DeliveryReason, string>
  for (const reason of DELIVERY_REASONS) map[reason] = REASON_WORDS[reason][language]
  return map
}

/** The digest needs a workspace; a caller that sends none (the policy editor) gets no digest status. */
const hasScope = (req: Request) => new URL(req.url).searchParams.has('workspaceId')

export const GET = withRoute(async (req: Request) => {
  // LH-AUTH: the digest status is the caller's own. `LOCAL_ACTOR_ID` no longer exists, so the
  // reader is the principal instead of a constant that made every caller the same person.
  const principal = requirePrincipal(req, { allowMember: true })
  requireKeyHolds(principal, 'content.read')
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
    // The collaboration digest: schedule, holds and what the next one would carry (COL-039).
    digest: hasScope(req) ? digestStatus(pageScope(req, 'content.read'), principal.actorId) : null,
  })
})

export const PUT = withRoute(async (req: Request) => {
  requirePrincipal(req, { capability: 'content.edit' })
  const body = await readJson(req, notificationPrefsSchema)
  const prefs = updateNotificationPrefs(body)
  return Response.json({ ok: true, prefs })
})

const digestActionSchema = z.object({ action: z.enum(['run-if-due', 'send-now']) }).strict()

/**
 * POST /api/notifications/prefs { action } — the collaboration digest (COL-039).
 * `run-if-due` is what the scheduler calls; `send-now` is the button in the center.
 * Both answer with the notice to show, or `delivered: false` when nothing was due,
 * nothing was waiting, or quiet hours or Do-Not-Disturb are holding it back.
 */
export const POST = withRoute(async (req: Request) => {
  // LH-AUTH: the digest runs for the caller, so one member's send-now cannot deliver another
  // member's waiting comments.
  const principal = requirePrincipal(req, { allowMember: true })
  requireKeyHolds(principal, 'content.edit')
  const body = await readJson(req, digestActionSchema)
  const result = runDigest(pageScope(req, 'content.read'), principal.actorId, {
    force: body.action === 'send-now',
  })
  return Response.json({
    ok: true,
    delivered: result !== null,
    notice: result?.notice ?? null,
    eventCount: result?.eventCount ?? 0,
    digest: digestStatus(pageScope(req, 'content.read'), principal.actorId),
  })
})
