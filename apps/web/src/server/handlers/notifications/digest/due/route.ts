/**
 * The digest scheduler's entry point (spec 09 COL-039). POST runs every digest that is due now: it
 * walks the people who have a digest turned on and runs the ones whose next run has arrived, which
 * is idempotent because a run only carries events no earlier digest delivered.
 *
 * A cron calls this: `curl -X POST -H 'authorization: Bearer <owner key>' .../api/notifications/digest/due`.
 * Nothing in this file cares how the call is scheduled.
 */
import { runDigestFor } from '@learning-hub/db/repos/digest-runner'
import { latestDigestRun } from '@learning-hub/db/repos/digest-runs'
import { listDigestSubscribers } from '@learning-hub/db/repos/digest-settings'
import { nextDigestAt } from '@learning-hub/core/notification-center/digest'
import { withRoute } from '@/lib/api'
import { requirePrincipal } from '@/lib/auth'
import { pageScope } from '../../../pages/_collab'

export const access = {
  public: false,
  scope: 'workspace-member',
  capabilities: ['content.edit', 'content.read'],
} as const

const HOUR = 60 * 60 * 1000
const DAY = 24 * HOUR

export const POST = withRoute(async (req: Request) => {
  requirePrincipal(req, { capability: 'content.edit' })
  const workspaceId = pageScope(req, 'content.read')
  const now = Date.now()
  const results = []
  for (const settings of listDigestSubscribers()) {
    const last = latestDigestRun(settings.userId)?.periodEnd ?? null
    const span = settings.frequency === 'hourly' ? HOUR : DAY
    const dueAt =
      last === null
        ? now
        : Math.min(
            last + span,
            nextDigestAt({
              frequency: settings.frequency ?? 'daily',
              localHour: settings.localHour,
              now,
              lastRunAt: last,
            }),
          )
    if (last !== null && dueAt > now) continue
    const result = runDigestFor({ userId: settings.userId, workspaceId, now })
    results.push({ userId: settings.userId, ...result })
  }
  return Response.json({ ok: true, ran: results.length, results })
})
