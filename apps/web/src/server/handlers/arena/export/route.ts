/**
 * /api/arena/export — download the arena record book.
 *
 * GET ?format=csv|json (default csv) → attachment of every settled run,
 * oldest first (capped at 2000). The JSON form is versioned and flagged
 * selfReported: arena grades are client-controlled, so the file is a personal
 * practice log. Read-only; nothing here touches coins, SRS or settlement.
 */
import { z } from 'zod'
import { listArenaRunsForExport } from '@learning-hub/db/repos/arena'
import {
  arenaRunsToCsv,
  buildArenaExport,
  type ArenaExportRun,
} from '@learning-hub/core/arena/export'
import { readQuery, withRoute } from '@/lib/api'
import { requirePrincipal } from '@/lib/auth'
import { worldUserId } from '@/server/handlers/world/owner'

export const access = { public: false, scope: 'actor', capability: 'content.read' } as const

const querySchema = z.object({
  format: z.enum(['csv', 'json']).default('csv'),
})

export const GET = withRoute(async (req: Request) => {
  const principal = requirePrincipal(req, { capability: 'content.read' })
  const { format } = readQuery(req, querySchema)
  // The record book is the caller's own runs, keyed the way the write path keys them (#7720).
  const runs: ArenaExportRun[] = listArenaRunsForExport({ userId: worldUserId(principal) }).map((r) => ({
    id: r.id,
    createdAt: r.createdAt,
    result: r.result,
    archetype: r.archetype,
    boss: r.boss,
    rounds: r.rounds,
    correct: r.correct,
    accuracy: r.accuracy,
    bestCombo: r.bestCombo,
    crits: r.crits,
    score: r.score,
    coins: r.coins,
    xp: r.xp,
    durationMs: r.durationMs,
    deckIds: r.deckIds,
  }))
  const stamp = new Date().toISOString().slice(0, 10)
  if (format === 'json') {
    return new Response(JSON.stringify(buildArenaExport(runs), null, 2), {
      status: 200,
      headers: {
        'content-type': 'application/json; charset=utf-8',
        'content-disposition': `attachment; filename="arena-record-${stamp}.json"`,
      },
    })
  }
  return new Response(arenaRunsToCsv(runs), {
    status: 200,
    headers: {
      'content-type': 'text/csv; charset=utf-8',
      'content-disposition': `attachment; filename="arena-record-${stamp}.csv"`,
    },
  })
})
