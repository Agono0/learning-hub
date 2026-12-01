/**
 * Collaboration digest (spec 09 COL-039). POST runs the digest for the current period: it reads the
 * person's mentions, replies and resolutions, groups them with the core rules, records the run, marks
 * every event it carried as delivered, and writes the in-app entry. GET reads the newest runs and the
 * in-app entries, so a person with email off still sees the digest in the app.
 *
 * The scheduler calls POST; nothing here depends on how it is triggered. The in-app entry is the
 * recorded run itself (one row per period), which GET serves; it is not yet in the notification
 * center's history feed, whose channel catalog belongs to another lane.
 */
import { z } from 'zod'
import {
  buildDigest,
  digestEnabled,
  nextDigestAt,
  shiftForQuietHours,
  type DigestEvent,
} from '@learning-hub/core/notification-center/digest'
import {
  deliveredDigestKeys,
  digestPeriodStart,
  latestDigestRun,
  listDigestEvents,
  listStoredPages,
  markDigestDelivered,
  recordDigestRun,
} from '@learning-hub/db'
import { readJson, readQuery, withRoute } from '@/lib/api'
import { requirePrincipal } from '@/lib/auth'
import { LOCAL_ACTOR_ID, newId, pageScope } from '../../pages/_collab'

const querySchema = z.object({ workspaceId: z.string().optional() }).strict()

const runSchema = z
  .object({
    /** 'hourly' or 'daily'; a person with neither set gets no digest. */
    frequency: z.enum(['hourly', 'daily']).nullable().optional(),
    emailEnabled: z.boolean().optional(),
    localHour: z.number().int().min(0).max(23).optional(),
    /** End of the quiet window when the moment is quiet, so delivery moves rather than drops. */
    quietUntil: z.number().int().min(0).nullable().optional(),
    /** Overrides for a test or a backfill; the default period is the last day. */
    since: z.number().int().min(0).optional(),
    until: z.number().int().min(0).optional(),
  })
  .strict()

const DAY = 24 * 60 * 60 * 1000

export const GET = withRoute(async (req: Request) => {
  requirePrincipal(req)
  pageScope(req)
  readQuery(req, querySchema)
  const run = latestDigestRun(LOCAL_ACTOR_ID)
  return Response.json({ ok: true, run })
})

export const POST = withRoute(async (req: Request) => {
  requirePrincipal(req)
  const workspaceId = pageScope(req)
  const input = await readJson(req, runSchema)
  const now = Date.now()
  const until = input.until ?? now
  const since = input.since ?? digestPeriodStart(LOCAL_ACTOR_ID, until - DAY)
  const enabled = digestEnabled({
    frequency: input.frequency ?? null,
    emailEnabled: input.emailEnabled ?? false,
  })
  if (!enabled.send)
    return Response.json({ ok: true, sent: false, reason: 'digest.off', digest: null })

  const pageIds = listStoredPages(workspaceId, true).map((page) => page.id)
  const events: DigestEvent[] = listDigestEvents({
    userId: LOCAL_ACTOR_ID,
    visiblePageIds: pageIds,
    since,
    until,
  })
  const already = deliveredDigestKeys(
    LOCAL_ACTOR_ID,
    events.map((event) => event.id),
  )
  const digest = buildDigest({
    events: events.filter((event) => !already.has(event.id)),
    visiblePageIds: new Set(pageIds),
    periodStart: since,
    periodEnd: until,
  })
  if (!digest) return Response.json({ ok: true, sent: false, reason: 'digest.empty', digest: null })

  const runId = newId('digest')
  const run = recordDigestRun(
    {
      id: runId,
      userId: LOCAL_ACTOR_ID,
      periodStart: since,
      periodEnd: until,
      eventCount: digest.deliveredIds.length,
    },
    { now },
  )
  markDigestDelivered({ userId: LOCAL_ACTOR_ID, runId, keys: digest.deliveredIds }, { now })
  const deliveredAt = shiftForQuietHours({ at: now, quietUntil: input.quietUntil ?? null })
  const next = nextDigestAt({
    frequency: input.frequency ?? 'daily',
    localHour: input.localHour ?? 8,
    now,
    lastRunAt: now,
  })
  return Response.json({
    ok: true,
    sent: true,
    inApp: enabled.inApp,
    email: enabled.email,
    run,
    digest,
    deliveredAt,
    nextAt: next,
  })
})
