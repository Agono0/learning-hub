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
import { getWorkspaceSettings } from '@learning-hub/db/repos/workspace-admin'
import {
  recordBackupRunCompletion,
  recordRestoreDrillCompletion,
  writeWorkspaceRetentionSettings,
} from '@/server/operator-area-state'
import { ApiError, readJson, readQuery, withRoute } from '@/lib/api'
import { requireKeyHolds, requirePrincipal, requireSeat } from '@/lib/auth'

export const access = {
  public: false,
  scope: 'workspace-member',
  capabilities: ['content.edit', 'content.read'],
} as const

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
  const principal = requirePrincipal(req)
  requireKeyHolds(principal, 'content.read')
  const { workspaceId } = readQuery(req, querySchema)
  requireSeat(principal, workspaceId)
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

const backupRunSchema = z.object({
  id: z.string().trim().min(1).max(200),
  startedAt: z.string().trim().min(1).max(40),
  finishedAt: z.string().trim().min(1).max(40).nullable(),
  bytes: z.number().int().nonnegative().nullable(),
  outcome: z.enum(['succeeded', 'failed']),
  causeClass: z.enum(['storage', 'load', 'platform_fault']).nullable(),
})

const eventSchema = z.discriminatedUnion('kind', [
  z.object({
    kind: z.literal('backup-run-completed'),
    workspaceId: z.string().trim().min(1).max(200),
    run: backupRunSchema,
  }),
  z.object({
    kind: z.literal('drill-completed'),
    workspaceId: z.string().trim().min(1).max(200),
    at: z.string().trim().min(1).max(40),
  }),
  z.object({
    kind: z.literal('retention-settings'),
    workspaceId: z.string().trim().min(1).max(200),
    periods: z.record(z.string(), z.unknown()),
  }),
])

/**
 * POST the write behind a read: the completion hooks for the backup-run and restore-drill jobs,
 * and the retention settings save. The writers live in `@/server/operator-area-state`; a refused
 * retention write names every unanswered or out-of-range kind. Runs and drills carry outcomes and
 * times only - no backup content crosses this route.
 */
export const POST = withRoute(async (req: Request) => {
  const principal = requirePrincipal(req)
  requireKeyHolds(principal, 'content.edit')
  const body = await readJson(req, eventSchema)
  requirePrincipal(req, { workspaceId: body.workspaceId })
  if (body.kind === 'backup-run-completed') {
    const result = recordBackupRunCompletion({
      workspaceId: body.workspaceId,
      actorId: principal.actorId,
      run: body.run,
    })
    return Response.json(result, { headers: noStore })
  }
  if (body.kind === 'drill-completed') {
    recordRestoreDrillCompletion({
      workspaceId: body.workspaceId,
      actorId: principal.actorId,
      at: body.at,
    })
    return Response.json({ ok: true }, { headers: noStore })
  }
  const result = writeWorkspaceRetentionSettings({
    workspaceId: body.workspaceId,
    actorId: principal.actorId,
    periods: body.periods,
  })
  if (!result.ok) {
    throw new ApiError(
      400,
      result.problems.map((problem) => problem.detail).join(' '),
      undefined,
      'retention_incomplete',
    )
  }
  return Response.json({ ok: true }, { headers: noStore })
})
