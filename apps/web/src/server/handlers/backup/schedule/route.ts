/**
 * The backup schedule of a workspace (spec 04 PGS-341, PGS-342).
 *
 * GET /api/backup/schedule?workspaceId=  the schedule, with the default when none is set
 * PUT /api/backup/schedule?workspaceId=  { enabled?, frequency?, hour?, keep?, destination? }
 *   A destination is checked before it is stored: a path with `..`, an empty path, or a path inside
 *   the app data folder is refused with the reason rather than saved and failing later.
 */
import { z } from 'zod'
import {
  nextBackupRunAt,
  validateDestinationPath,
  validateKeep,
} from '@learning-hub/core/pages/index'
import { getBackupSchedule, setBackupSchedule } from '@learning-hub/db/repos/backup-schedule'
import { appendAuditEvent } from '@learning-hub/db/repos/workspace-audit-trail'
import { withTransaction } from '@learning-hub/db/transaction'
import type { LearningHubDB } from '@learning-hub/db/client'
import { readJson, withRoute } from '@/lib/api'
import { requirePrincipal } from '@/lib/auth'
import { pageScope } from '../../pages/_collab'

export const access = {
  public: false,
  scope: 'workspace-member',
  capability: 'settings.workspace',
} as const

const body = z
  .object({
    enabled: z.boolean().optional(),
    frequency: z.enum(['daily', 'weekly', 'monthly']).optional(),
    hour: z.coerce.number().int().min(0).max(23).optional(),
    keep: z.coerce.number().int().optional(),
    destination: z.string().max(1024).optional(),
  })
  .strict()

export const GET = withRoute(async (req: Request) => {
  // The schedule carries the destination, a path on the server, so reading it is a settings read.
  const workspaceId = pageScope(req, 'settings.workspace')
  return Response.json({ schedule: getBackupSchedule(workspaceId) })
})

export const PUT = withRoute(async (req: Request) => {
  // Changing when, where and how many backups are kept is a workspace setting.
  const workspaceId = pageScope(req, 'settings.workspace')
  const input = await readJson(req, body)
  if (input.keep !== undefined) {
    const keep = validateKeep(input.keep)
    if (!keep.ok)
      return Response.json({ error: 'keep-out-of-range', range: keep.range }, { status: 400 })
  }
  if (input.destination !== undefined && input.destination !== '') {
    const path = validateDestinationPath(input.destination, process.env.APP_DATA_DIR ?? '')
    if (!path.ok)
      return Response.json({ error: 'destination', problem: path.problem }, { status: 400 })
  }
  const current = getBackupSchedule(workspaceId)
  const merged = { ...current, ...input, workspaceId }
  // The next run follows the chosen frequency from today, so the panel can show when it will happen.
  const nextRunAt = merged.enabled
    ? nextBackupRunAt(merged.frequency, merged.hour, Date.now())
    : null
  // When, where and how many backups are kept is a workspace setting, so the log records the old
  // and the new schedule in the same transaction as the row.
  const schedule = withTransaction((tx) => {
    const db = tx as unknown as LearningHubDB
    const written = setBackupSchedule({ ...input, workspaceId, nextRunAt }, { db })
    const settings = (s: typeof written) => ({
      enabled: s.enabled,
      frequency: s.frequency,
      hour: s.hour,
      keep: s.keep,
      destination: s.destination,
    })
    appendAuditEvent(db, {
      workspaceId,
      actor: requirePrincipal(req, { allowMember: true }).actorId,
      action: 'workspace.settings.changed',
      target: 'backup.schedule',
      oldValue: settings(current),
      newValue: settings(written),
    })
    return written
  })
  return Response.json({ schedule })
})
