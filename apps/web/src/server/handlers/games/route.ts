/**
 * /api/games — matching-pairs game.
 * GET  { deckId } → playable pairs (generateMatchingPairs over the deck's cards).
 * POST { deckId, correct, total, cardIds? | pairs?, timeMs? } → derive one FSRS
 *   grade from the round accuracy (gradeForAccuracy from core), then run the
 *   canonical engine ONCE: executeBatchReview() over the played cards
 *   (sampled cardIds/pairs, or a sample from the deck when the client only
 *   reports counts). One atomic BEGIN IMMEDIATE transaction covers cards +
 *   revlog (collision-safe ids) + xp_events + streak + Elo/BKT mastery.
 */
import { queryId, queryInt } from '@/lib/query-params'
import { and, eq, inArray } from 'drizzle-orm'
import { z } from 'zod'
import { db } from '@learning-hub/db/client'
import { executeBatchReview } from '@learning-hub/db/review-service'
import { cards } from '@learning-hub/db/schema/01-content'
import { generateMatchingPairs, gradeForAccuracy } from '@learning-hub/core/games'
import { readJson, withRoute } from '@/lib/api'
import { requirePrincipal } from '@/lib/auth'
import { requireCardInWorkspace, requireDeckInWorkspace } from '@/server/deck-scope'

export const access = {
  public: false,
  scope: 'workspace-member',
  capabilities: ['content.edit', 'content.read'],
} as const

export const GET = withRoute(async (req: Request) => {
  const principal = requirePrincipal(req, { capability: 'content.read' })
  const url = new URL(req.url)
  const deckId = queryId(url.searchParams, 'deckId')
  const maxPairs = queryInt(url.searchParams, 'maxPairs', { fallback: 8, min: 2, max: 12 })
  if (deckId === null) return Response.json({ error: 'deckId required' }, { status: 400 })
  // The pairs are made from the deck's cards, so the deck is checked before a card is read (#2421).
  requireDeckInWorkspace(deckId, principal.workspaceId)
  const rows = await db
    .select()
    .from(cards)
    .where(and(eq(cards.deckId, deckId), eq(cards.suspended, false)))
    .limit(60)
  const game = generateMatchingPairs(
    rows.map((r) => ({ id: r.id, type: r.type, content: r.content, tags: r.tags })),
    { maxPairs },
  )
  return Response.json({
    ok: true,
    deckId,
    pairs: game.pairs,
    lefts: game.lefts,
    rights: game.rights,
  })
})

/** A played pair id: a bare card id, or a pair object carrying one (GET's shape). */
const playedId = z.union([
  z.number().int().positive(),
  z.object({ cardId: z.number().int().positive() }),
])

const gameBodySchema = z.object({
  deckId: z.number().int().positive(),
  correct: z.number().int().min(0),
  total: z.number().int().min(1),
  cardIds: z.array(playedId).optional(),
  pairs: z.array(playedId).optional(),
  timeMs: z.number().min(0).optional(),
})

export const POST = withRoute(async (req: Request) => {
  const principal = requirePrincipal(req, { capability: 'content.edit' })
  const body = await readJson(req, gameBodySchema)
  // Scheduling is a write on every card it touches: the deck and each played card are checked
  // against the caller before the batch grade is applied (#2421).
  requireDeckInWorkspace(body.deckId, principal.workspaceId)

  const accuracy = body.correct / body.total
  const grade = gradeForAccuracy(accuracy)
  const confidence = 1 as const // games have no "unsure" toggle
  const timeMs = body.timeMs ?? 5000

  // which cards to schedule: the played ones when provided, else a sample
  const playedIds = (body.cardIds ?? body.pairs)?.map((id) =>
    typeof id === 'number' ? id : id.cardId,
  )
  for (const playedId of playedIds ?? []) requireCardInWorkspace(playedId, principal.workspaceId)
  let played = await db
    .select({ id: cards.id })
    .from(cards)
    .where(playedIds?.length ? inArray(cards.id, playedIds) : eq(cards.deckId, body.deckId))
    .limit(20)
  if (played.length > 8) {
    played = played.slice(0, 8)
  }

  // ONE atomic, collision-safe engine call (round 2+ used to crash with
  // UNIQUE constraint failed: every card got the same revlog id).
  const results = await executeBatchReview(
    played.map((row) => ({ cardId: row.id, grade, confidence, timeMs })),
  )

  // XP: the engine awards per-card review XP (incl. recall bonus for Good/Easy).
  const xp = results.reduce((acc, r) => acc + r.xpEarned, 0)
  const lastStreak = results.at(-1)?.streak
  const streak = lastStreak
    ? { current: lastStreak.current, best: lastStreak.best }
    : { current: 0, best: 0 }

  // elo per unique skill across the played cards (last rating wins per skill)
  const eloBySkill = new Map<number, { skillId: number; ratingAfter: number }>()
  for (const r of results) {
    if (r.elo)
      eloBySkill.set(r.elo.skillId, { skillId: r.elo.skillId, ratingAfter: r.elo.ratingAfter })
  }

  return Response.json({
    ok: true,
    grade,
    accuracy,
    reviewedCardIds: results.map((r) => r.card.id),
    xp,
    streak,
    elo: Array.from(eloBySkill.values()),
  })
})
