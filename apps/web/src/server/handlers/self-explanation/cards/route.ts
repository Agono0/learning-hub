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
 */
import { and, eq, inArray } from 'drizzle-orm'
import { z } from 'zod'
import { db } from '@learning-hub/db/client'
import { cards, decks } from '@learning-hub/db/schema/01-content'
import { withTransaction } from '@learning-hub/db/transaction'
import { eventBus } from '@learning-hub/core/events'
import { validateCardContent } from '@learning-hub/core/cards'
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
      }),
    )
    .min(1)
    .max(200),
})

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
  const due = new Date().toISOString()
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
          due,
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
