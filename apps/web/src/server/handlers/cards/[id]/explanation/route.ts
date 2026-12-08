/**
 * /api/cards/[id]/explanation — why this card is due, from its own rows (spec 10.36 DBG-001).
 * The chain is built in core; this handler only reads what it needs and never recomputes an interval.
 */
import { and, desc, eq, isNull } from 'drizzle-orm'
import { db } from '@learning-hub/db/client'
import { cards, decks, revlog } from '@learning-hub/db/schema/01-content'
import { explainCard } from '@learning-hub/core/cards/explain'
import { ApiError, withRoute } from '@/lib/api'
import { requirePrincipal } from '@/lib/auth'
import { writeScope } from '@/server/write-scope'

export const access = { public: false, scope: 'actor', capability: 'content.read' } as const

export const GET = withRoute(async (req: Request, ctx: { params: Promise<{ id: string }> }) => {
  const principal = requirePrincipal(req, { capability: 'content.read' })
  const { id } = await ctx.params
  const cardId = Number(id)
  if (!Number.isInteger(cardId) || cardId <= 0) throw new ApiError(400, 'invalid id')

  // The id comes from the address, so the capability says nothing about this row (#7089). A card
  // takes its workspace from its deck; `null` is the install's own content, so it matches `isNull`
  // rather than matching nothing (`eq(column, null)` compiles and never matches).
  const scope = writeScope(principal)
  const card = db
    .select()
    .from(cards)
    .where(
      and(
        eq(cards.id, cardId),
        scope.workspaceId === null
          ? isNull(cards.workspaceId)
          : eq(cards.workspaceId, scope.workspaceId),
      ),
    )
    .get()
  if (!card) throw new ApiError(404, 'card not found')

  const lastReview =
    db
      .select()
      .from(revlog)
      .where(eq(revlog.cardId, cardId))
      .orderBy(desc(revlog.reviewedAt))
      .limit(1)
      .get() ?? null
  const deck = db.select().from(decks).where(eq(decks.id, card.deckId)).get() ?? null

  // The learner's own day boundary decides the due day, so the client sends its offset.
  const offsetMinutes = Number(
    new URL(req.url).searchParams.get('offsetMinutes') ?? String(new Date().getTimezoneOffset()),
  )

  return Response.json(
    explainCard({
      card: {
        id: card.id,
        state: card.state,
        due: card.due,
        suspended: card.suspended,
        buryUntil: card.buryUntil,
        learningStep: card.learningStep,
        reps: card.reps,
        lapses: card.lapses,
        lastReview: card.lastReview,
        scheduledDays: card.scheduledDays,
        elapsedDays: card.elapsedDays,
        stability: card.stability,
        difficulty: card.difficulty,
      },
      lastReview: lastReview
        ? {
            rating: lastReview.rating,
            reviewedAt: lastReview.reviewedAt,
            scheduledDays: lastReview.scheduledDays,
            elapsedDays: lastReview.elapsedDays,
            retrievability: lastReview.retrievability ?? null,
            state: lastReview.state,
          }
        : null,
      offsetMinutes: Number.isFinite(offsetMinutes) ? offsetMinutes : 0,
      nowIso: new Date().toISOString(),
      deckPausedUntil: deck?.pausedUntil ?? null,
    }),
  )
})
