/**
 * /api/social/duels — 1v1 rapid-recall duel matchmaking & results.
 *
 * Nothing is recorded. A duel row names two players and a winner, and this build cannot prove any
 * of the three: there is no per-account alias to resolve them from (`getOnlineIdentity` is one
 * install-wide row), so every value would come from the request. A row like that reads back exactly
 * like a played one, which is fabricated data in the database rather than on the wire. So POST
 * refuses, GET still serves the rows that are there, and recording comes back when a duel has two
 * verified players to name (#2835).
 */
import { queryLimit } from '@/lib/query-params'
import { z } from 'zod'
import { listRecentDuels } from '@learning-hub/db/repos/guilds'
import { ApiError, readJson, withRoute } from '@/lib/api'
import { requirePrincipal } from '@/lib/auth'
import { createAppTranslator } from '@/lib/app-translator'
import './duels-lane-catalogs'

export const access = {
  public: false,
  scope: 'actor',
  capabilities: ['content.edit', 'content.read'],
} as const

const recordDuelSchema = z.object({
  player1Alias: z.string().min(1),
  player2Alias: z.string().min(1),
  winnerAlias: z.string().optional(),
  player1Score: z.number().int().nonnegative(),
  player2Score: z.number().int().nonnegative(),
  // A rating is not a field. An older client may still send one; it is stripped, never read, and
  // never echoed back as a change this route did not make.
})

/** The language the caller asked for, from the header the browser and the client already send. */
function localeFor(req: Request): string {
  return req.headers.get('accept-language')?.split(',')[0]?.trim() ?? 'en'
}

export const GET = withRoute(async (req: Request) => {
  requirePrincipal(req, { capability: 'content.read' })
  const url = new URL(req.url)
  const limit = queryLimit(url.searchParams, 10, 50)
  const duels = listRecentDuels(limit)

  return Response.json({
    ok: true,
    duels,
  })
})

export const POST = withRoute(async (req: Request) => {
  requirePrincipal(req, { capability: 'content.edit' })
  // Parsed before the refusal so a malformed body still answers 400, and so the refusal below is
  // about the record, not about the shape of the request.
  await readJson(req, recordDuelSchema)
  const { t } = createAppTranslator(localeFor(req), 'latn')
  throw new ApiError(409, t('duels.not.recorded'), undefined, 'duel_not_recorded')
})
