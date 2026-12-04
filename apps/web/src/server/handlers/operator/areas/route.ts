/**
 * /api/operator/areas (WS-2 and OPS-1 behind spec 15.13, spec 27.18).
 *
 * GET the console's read-only areas for one workspace: backups and the restore-drill cadence,
 * duplicating, offboarding, the runbook check against the job registry, sign-in history notes,
 * retention settings, the service-key inventory, the support-session limits, the leak
 * classification and the break-glass policy. Everything is assembled by `core/operator/areas` from
 * the rule modules; this route only collects the stored facts those rules read (backup runs, the
 * last drill, the retention row) from the workspace's settings, and passes the clock.
 *
 * The route returns no secret value, no key and no user content: the areas have no field that
 * could carry one, which `core/operator/areas.areasReadASecretValue()` states and a test holds.
 * Owner-only, the same gate the other platform-level operator routes use.
 */
import { z } from 'zod'
import { operatorAreas } from '@learning-hub/core/operator/areas'
import type { BackupRun } from '@learning-hub/core/admin/backups'
import { getWorkspaceSettings } from '@learning-hub/db'
import { readQuery, withRoute } from '@/lib/api'
import { requirePrincipal } from '@/lib/auth'

const noStore = { 'cache-control': 'no-store' }

const querySchema = z.object({ workspaceId: z.string().trim().min(1).max(200) })

/** One stored workspace setting, or undefined. The areas read state, never a value. */
function setting(workspaceId: string, key: string): unknown {
  return getWorkspaceSettings(workspaceId).find((row) => row.key === key)?.value
}

function backupRuns(workspaceId: string): BackupRun[] {
  const raw = setting(workspaceId, 'admin.backupRuns')
  if (!Array.isArray(raw)) return []
  return raw.filter(
    (run): run is BackupRun =>
      typeof run === 'object' &&
      run !== null &&
      typeof (run as BackupRun).id === 'string' &&
      typeof (run as BackupRun).startedAt === 'string' &&
      ((run as BackupRun).outcome === 'succeeded' || (run as BackupRun).outcome === 'failed'),
  )
}

export const GET = withRoute(async (req: Request) => {
  requirePrincipal(req)
  const { workspaceId } = readQuery(req, querySchema)
  const lastDrillAt = setting(workspaceId, 'admin.lastDrillAt')
  const storedRetention = setting(workspaceId, 'retention.settings')
  const rehearsalMonths = setting(workspaceId, 'operator.monthsSinceRotationRehearsal')
  const areas = operatorAreas({
    hosted: true,
    backupRuns: backupRuns(workspaceId),
    lastDrillAt: typeof lastDrillAt === 'string' ? lastDrillAt : null,
    storedRetention:
      typeof storedRetention === 'object' && storedRetention !== null
        ? (storedRetention as Record<string, unknown>)
        : null,
    monthsSinceRotationRehearsal: typeof rehearsalMonths === 'number' ? rehearsalMonths : 0,
    todayIso: new Date().toISOString(),
  })
  return Response.json({ areas, readsASecretValue: false }, { headers: noStore })
})
