/**
 * The backup scheduler's entry point (spec 04 PGS-341). POST runs every schedule in the workspace
 * that is due now and answers one line per schedule it ran.
 *
 * A cron calls this, the way it calls notifications/digest/due:
 *   curl -X POST -H 'authorization: Bearer <owner key>' '.../api/backup/due?workspaceId=<id>'
 * The web server also calls the same runner on a timer (`src/instrumentation.ts`), so an install
 * with no cron still runs its schedules. Nothing in this file cares how the call is scheduled.
 */
import { withRoute } from '@/lib/api'
import { requirePrincipal } from '@/lib/auth'
import { pageScope } from '../../pages/_collab'
import { runDueBackups } from '../../../backup-due'

export const access = {
  public: false,
  scope: 'workspace-member',
  capability: 'settings.workspace',
} as const

export const POST = withRoute(async (req: Request) => {
  requirePrincipal(req)
  const workspaceId = pageScope(req, 'settings.workspace')
  const results = await runDueBackups({ workspaceId })
  return Response.json({
    ok: true,
    ran: results.filter((r) => r.outcome === 'ran').length,
    results,
  })
})
