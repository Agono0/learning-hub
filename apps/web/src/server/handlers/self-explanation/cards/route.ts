/**
 * /api/self-explanation/cards: "Export to Review Engine" from the self-explanation studio.
 *
 * POST { cards: [{ id, front, back, tags }] } files the cards in the "self-explanation" deck
 * (created on first use). Each card carries `sourceKey` = `selfexplanation:<id>`, so exporting the
 * same problem twice adds nothing and reports `skipped`.
 *
 * This is the same shape as /api/dual-coding/cards, on purpose: both studios build FSRS cards and
 * hand them to the review engine, and a learner who exports from either should end up with cards
 * that come due rather than a JSON blob on the clipboard.
 *
 * Each card may also carry the `depth` the studio measured for that step's explanation (0-100), and
 * then it comes due at the delay that depth earns rather than immediately (#2245). Before this the
 * export was the same cards at `due = now` whether the learner explained the derivation or skipped
 * it, so nothing the studio measured could reach the session that followed.
 */
import { and, eq, inArray } from 'drizzle-orm'
import { z } from 'zod'
import { db } from '@learning-hub/db/client'
import { cards, decks } from '@learning-hub/db/schema/01-content'
import { withTransaction } from '@learning-hub/db/transaction'
import { eventBus } from '@learning-hub/core/events'
import { validateCardContent } from '@learning-hub/core/cards'
import { suggestedDelayMinutes } from '@learning-hub/core/free-recall'
import { ApiError, readJson, withRoute } from '@/lib/api'
import { requirePrincipal } from '@/lib/auth'
import { sameDeckWorkspace } from '@/server/deck-scope'

export const access = { public: false, scope: 'actor', capability: 'content.edit' } as const

// The deck row stores this id, never a display name: the list draws it through the catalog
// so an Arabic reader sees an Arabic name and the row is not language.
const DECK_ID = 'self-explanation'
const SOURCE = 'self-explanation'
const KEY_PREFIX = 'selfexplanation:'

const bodySchema = z.object({
  cards: z
    .array(
      z.object({
        id: z.string().min(1).max(200),
        front: z.string().min(1).max(4000),
        back: z.string().min(1).max(8000),
        tags: z.array(z.string().max(80)).max(20).default([]),
        /** The studio's justification depth for this step, 0-100. Absent means "due now". */
        depth: z.number().min(0).max(100).optional(),
      }),
    )
    .min(1)
    .max(200),
})

/**
 * When the retest comes due, from the depth the studio measured.
 *
 * `suggestedDelayMinutes` is the expanding-retrieval schedule the free-recall studio already uses:
 * ten minutes under 30, an hour under 60, six hours under 85, a day at 85 and above. The range it
 * can return is those four values, so the floor is ten minutes and the ceiling is a day - a strong
 * explanation is not re-asked in four minutes and a weak one is not parked for four years.
 *
 * A card that arrives without a depth keeps the behaviour every caller had before: due now.
 */
function dueFor(depth: number | undefined): string {
  const at = depth === undefined ? Date.now() : Date.now() + suggestedDelayMinutes(depth) * 60_000
  return new Date(at).toISOString()
}

export const POST = withRoute(async (req: Request) => {
  const principal = requirePrincipal(req, { capability: 'content.edit' })
  const body = await readJson(req, bodySchema)
  const keys = body.cards.map((c) => `${KEY_PREFIX}${c.id}`)
  const existing = new Set(
    db
      .select({ k: cards.sourceKey })
      .from(cards)
      .where(inArray(cards.sourceKey, keys))
      .all()
      .map((r) => r.k),
  )
  const fresh = body.cards.filter((c) => !existing.has(`${KEY_PREFIX}${c.id}`))
  let deckId = 0
  let created = 0

  withTransaction((tx) => {
    const found = tx
      .select()
      .from(decks)
      .where(and(eq(decks.name, DECK_ID), sameDeckWorkspace(principal.workspaceId)))
      .get()
    // The card's workspace is its deck's, whichever branch supplied the deck (#2421).
    const deck = found
      ? found
      : tx
          .insert(decks)
          .values({ workspaceId: principal.workspaceId, name: DECK_ID, emoji: '🧠' })
          .returning()
          .get()
    deckId = deck.id
    for (const c of fresh) {
      const validated = validateCardContent('basic', { basic: { front: c.front, back: c.back } })
      if (!validated.ok) throw new ApiError(400, `invalid card ${c.id}`)
      tx.insert(cards)
        .values({
          deckId,
          workspaceId: deck.workspaceId,
          type: 'basic',
          content: validated.data,
          tags: ['self-explained', ...c.tags],
          source: SOURCE,
          sourceKey: `${KEY_PREFIX}${c.id}`,
          due: dueFor(c.depth),
        })
        .run()
      created++
    }
  })

  if (created > 0) eventBus.emit('card.created', { deckId, count: created })
  return Response.json(
    { ok: true, deckId, created, skipped: body.cards.length - created },
    { status: 201 },
  )
})
