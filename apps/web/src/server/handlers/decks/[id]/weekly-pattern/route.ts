/**
 * /api/decks/:id/weekly-pattern — a deck's weekly pattern of normal, lighter and rest days
 * (spec 10.84 LWD-001 to LWD-003).
 *
 * GET answers the pattern, the deck's daily limit, and the next fourteen days as the plan reads them.
 * PUT saves a pattern after the core rules accept it. Both only touch the deck's own column: no card
 * row changes, and a rest day never blocks a review. The preview lives beside this route.
 *
 * Access: requirePrincipal is the first call in both verbs.
 */
import { z } from 'zod'
import {
  PREVIEW_DAYS,
  parseWeeklyPattern,
  planDays,
  weeklyReviewTarget,
} from '@learning-hub/core/decks/weekly-pattern'
import { localDayBoundsIso } from '@learning-hub/core/notification-center/index'
import {
  readDeckWeeklyPattern,
  setDeckWeeklyPattern,
} from '@learning-hub/db/repos/deck-weekly-pattern'
import { ApiError, readJson, withRoute } from '@/lib/api'
import { requirePrincipal } from '@/lib/auth'
import { requireDeckInWorkspace } from '@/server/deck-scope'

export const access = {
  public: false,
  scope: 'workspace-member',
  capabilities: ['content.create', 'content.read'],
} as const

const saveSchema = z.object({ pattern: z.array(z.unknown()).max(14) }).strict()

type Context = { params: Promise<{ id: string }> }

export function deckIdOf(id: string): number {
  const deckId = Number(id)
  if (!Number.isInteger(deckId) || deckId <= 0) {
    throw new ApiError(400, 'A deck id is required', undefined, 'deck_id_required')
  }
  return deckId
}

/** The learner's own day key, from the offset the client sends (minutes behind UTC). */
export function dayKeyFrom(req: Request): string {
  const offset = Number(new URL(req.url).searchParams.get('offsetMinutes') ?? '0')
  return localDayBoundsIso(Number.isFinite(offset) ? offset : 0).dayKey
}

/** The answer both verbs return, built from the stored deck row. */
export function answerFor(deckId: number, dayKey: string) {
  const row = readDeckWeeklyPattern(deckId)
  if (!row) throw new ApiError(404, 'No such deck', undefined, 'deck_not_found')
  return {
    ok: true,
    deckId,
    dayKey,
    cap: row.cap,
    pattern: row.pattern,
    isDefault: row.isDefault,
    weeklyTarget: weeklyReviewTarget(row.cap, row.pattern),
    plan: planDays(row.cap, row.pattern, dayKey, PREVIEW_DAYS),
  }
}

export const GET = withRoute(async (req: Request, ctx: Context) => {
  const principal = requirePrincipal(req, { capability: 'content.read' })
  const deckId = deckIdOf((await ctx.params).id)
  // The id names a deck and the capability is not workspace-scoped, so the pattern of another
  // workspace's deck would be readable here without this (#6433).
  requireDeckInWorkspace(deckId, principal.workspaceId)
  return Response.json(answerFor(deckId, dayKeyFrom(req)))
})

export const PUT = withRoute(async (req: Request, ctx: Context) => {
  const principal = requirePrincipal(req, { capability: 'content.create' })
  const deckId = deckIdOf((await ctx.params).id)
  requireDeckInWorkspace(deckId, principal.workspaceId)
  const body = await readJson(req, saveSchema)
  const parsed = parseWeeklyPattern(body.pattern)
  if (!parsed.ok) throw new ApiError(422, parsed.error, undefined, 'weekly_pattern_invalid')
  const saved = setDeckWeeklyPattern(deckId, parsed.pattern)
  if (!saved) throw new ApiError(404, 'No such deck', undefined, 'deck_not_found')
  return Response.json(answerFor(deckId, dayKeyFrom(req)))
})
