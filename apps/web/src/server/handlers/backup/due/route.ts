/**
 * The backup scheduler's entry point (spec 04 PGS-341). POST runs every schedule in the workspace
 * that is due now and answers one line per schedule it ran.
 *
 * A cron calls this, the way it calls notifications/digest/due:
 *   curl -X POST -H 'authorization: Bearer <owner key>' '.../api/backup/due?workspaceId=<id>'
 * The web server also calls the same runner on a timer (`src/instrumentation.ts`), so an install
 * with no cron still runs its schedules. Nothing in this file cares how the call is scheduled.
 */
import { roleCan } from '@learning-hub/core/workspace/capabilities'
import { pageWorkspaceRole } from '@learning-hub/db'
import { ApiError, withRoute } from '@/lib/api'
import { requirePrincipal } from '@/lib/auth'
import { pageScope } from '../../pages/_collab'
import { runDueBackups } from '../../../backup-due'

export const POST = withRoute(async (req: Request) => {
  const principal = requirePrincipal(req, { allowMember: true })
  const workspaceId = pageScope(req)
  // Running a workspace's schedules writes into it, so a seat that may only read must not start the
  // run. `pageScope`'s default need is `content.read`, which a viewer holds, so without this a
  // read-only member could run the workspace's backups and be answered 200. A key is not judged
  // here: its reach is the scopes it was minted with, which `pageScope` already bounds (PRM-004),
  // and the cron is the caller that presents one.
  if (principal.via !== 'api_key') {
    const role = pageWorkspaceRole({ workspaceId, principalId: principal.actorId })
    if (role === null || !roleCan({ baseRole: role }, 'content.edit'))
      throw new ApiError(403, 'This workspace is read-only for you', undefined, 'read_only')
  }
  const results = await runDueBackups({ workspaceId })
  return Response.json({
    ok: true,
    ran: results.filter((r) => r.outcome === 'ran').length,
    results,
  })
})
