/**
 * /api/tasks/archive (S3-11, the browse side).
 *
 * Archive was complete on the write side and had no read: a task moved into a tier left every list
 * (it is done, and the lists are open-only) with no screen anywhere that could show it again, so the
 * restore route existed and nothing could reach it. This lists what is in the tiers, newest first,
 * with the task's own content joined on, so the archive is a place rather than a disappearance.
 *
 * `tier=young|old|all` narrows; the counts cover the whole archive either way, because a section
 * header should not lie about how much is in the other section.
 */
import { z } from 'zod'
import { listArchivedTasks } from '@learning-hub/db/repos/tasks'
import { readQuery, withRoute } from '@/lib/api'
import { requirePrincipal } from '@/lib/auth'

export const access = { public: false, scope: 'actor', capability: 'content.read' } as const

const querySchema = z.object({ tier: z.enum(['young', 'old', 'all']).default('all') })

export const GET = withRoute(async (req: Request) => {
  requirePrincipal(req, { capability: 'content.read' })
  const q = readQuery(req, querySchema)
  const all = listArchivedTasks({})
  const rows = q.tier === 'all' ? all : all.filter((row) => row.tier === q.tier)
  const counts = { young: 0, old: 0, total: all.length }
  for (const row of all) counts[row.tier] += 1
  return Response.json({ tasks: rows, counts })
})
