/**
 * /api/social/duels — 1v1 rapid-recall duel matchmaking & results.
 */
import { queryLimit } from '@/lib/query-params'
import { z } from 'zod'
import { calculateElo } from '@learning-hub/core/guilds'
import { duelRatings, listRecentDuels, recordDuelResult } from '@learning-hub/db/repos/guilds'
import { ApiError, readJson, withRoute } from '@/lib/api'
import { requirePrincipal } from '@/lib/auth'

const recordDuelSchema = z.object({
  player1Alias: z.string().min(1),
  player2Alias: z.string().min(1),
  winnerAlias: z.string().optional(),
  player1Score: z.number().int().nonnegative(),
  player2Score: z.number().int().nonnegative(),
})

export const GET = withRoute(async (req: Request) => {
  requirePrincipal(req)
  const url = new URL(req.url)
  const limit = queryLimit(url.searchParams, 10, 50)
  const duels = listRecentDuels(limit)

  return Response.json({
    ok: true,
    duels,
  })
})

export const POST = withRoute(async (req: Request) => {
  requirePrincipal(req)
  const body = await readJson(req, recordDuelSchema)
  // A duel has two different players, and a named winner must be one of them. Before this check a
  // winner that matched neither alias was stored as a draw without any error.
  if (body.player1Alias === body.player2Alias)
    throw new ApiError(400, 'A duel needs two different players')
  if (
    body.winnerAlias &&
    body.winnerAlias !== body.player1Alias &&
    body.winnerAlias !== body.player2Alias
  )
    throw new ApiError(400, 'The winner must be one of the two players')

  // Replay BEFORE the write: the row this request stores is part of the history, and including it
  // here would report the rating the duel produced as the rating it started from.
  const ratings = duelRatings()
  const duel = recordDuelResult({
    player1Alias: body.player1Alias,
    player2Alias: body.player2Alias,
    winnerAlias: body.winnerAlias || null,
    player1Score: body.player1Score,
    player2Score: body.player2Score,
  })

  // Calculate new Elo ratings
  let p1Outcome: 1.0 | 0.5 | 0.0 = 0.5
  if (body.winnerAlias === body.player1Alias) p1Outcome = 1.0
  else if (body.winnerAlias === body.player2Alias) p1Outcome = 0.0

  const p2Outcome: 1.0 | 0.5 | 0.0 = p1Outcome === 1.0 ? 0.0 : p1Outcome === 0.0 ? 1.0 : 0.5

  // The ratings come from the stored duel history, not from the request (#2835): the body used to
  // carry both current ratings, so a caller chose the numbers the reply reported a change from.
  const player1CurrentElo = ratings[body.player1Alias] ?? 1200
  const player2CurrentElo = ratings[body.player2Alias] ?? 1200
  const player1NewElo = calculateElo(player1CurrentElo, player2CurrentElo, p1Outcome)
  const player2NewElo = calculateElo(player2CurrentElo, player1CurrentElo, p2Outcome)

  return Response.json({
    ok: true,
    duel,
    eloUpdates: {
      player1: { previous: player1CurrentElo, next: player1NewElo },
      player2: { previous: player2CurrentElo, next: player2NewElo },
    },
  })
})
