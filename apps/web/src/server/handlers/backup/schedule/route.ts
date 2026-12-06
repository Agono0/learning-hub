/**
 * The backup schedule of a workspace (spec 04 PGS-341, PGS-342).
 *
 * GET /api/backup/schedule?workspaceId=  the schedule, with the default when none is set
 * PUT /api/backup/schedule?workspaceId=  { enabled?, frequency?, hour?, keep?, destination? }
 *   A destination is checked before it is stored: a path with `..`, an empty path, or a path inside
 *   the app data folder is refused with the reason rather than saved and failing later.
 */
import { z } from 'zod'
import { nextRunDay, validateDestinationPath, validateKeep } from '@learning-hub/core/pages/index'
import { getBackupSchedule, setBackupSchedule } from '@learning-hub/db'
import { readJson, withRoute } from '@/lib/api'
import { pageScope } from '../../pages/_collab'
import { requirePrincipal, requireWorkspaceMember } from '@/lib/auth'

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
  const principal = requirePrincipal(req)
  const workspaceId = pageScope(req)
  requireWorkspaceMember(principal, workspaceId)
  return Response.json({ schedule: getBackupSchedule(workspaceId) })
})

export const PUT = withRoute(async (req: Request) => {
  const principal = requirePrincipal(req)
  const workspaceId = pageScope(req)
  requireWorkspaceMember(principal, workspaceId)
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
  const today = new Date()
  const next = nextRunDay(
    merged.frequency,
    { y: today.getFullYear(), m: today.getMonth() + 1, d: today.getDate() },
    today.getDate(),
  )
  const nextRunAt = merged.enabled
    ? new Date(next.y, next.m - 1, next.d, merged.hour, 0, 0, 0).getTime()
    : null
  const schedule = setBackupSchedule({ ...input, workspaceId, nextRunAt })
  return Response.json({ schedule })
})
