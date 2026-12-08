/**
 * /api/representations/translation-deck: turn a representational fluency
 * problem's translation challenges into real review cards (SPR-403).
 *
 * POST { problemId } builds the cards on the server from the calibrated
 * problem, files them in the "Representational Fluency" deck (created on first
 * use) and answers 201. Each card carries `sourceKey` = `translation:<cardId>`,
 * so posting the same problem again adds nothing and reports the existing cards
 * as `skipped`.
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
import {
  CALIBRATED_REPRESENTATIONAL_PROBLEMS,
  generateFSRSTranslationDeck,
} from '@learning-hub/core/representation/representational-fluency-engine.schema'

export const access = { public: false, scope: 'actor', capability: 'content.edit' } as const

const DECK_NAME = 'Representational Fluency'

const bodySchema = z.object({ problemId: z.string().min(1).max(120) })

/** POST /api/representations/translation-deck with { problemId }. */
export const POST = withRoute(async (req: Request) => {
  const principal = requirePrincipal(req, { capability: 'content.edit' })
  const { problemId } = await readJson(req, bodySchema)
  const problem = CALIBRATED_REPRESENTATIONAL_PROBLEMS.find((p) => p.id === problemId)
  if (!problem) throw new ApiError(404, 'unknown problem')

  const generated = generateFSRSTranslationDeck(problem)
  const keys = generated.map((c) => `translation:${c.id}`)
  const existing = new Set(
    db
      .select({ k: cards.sourceKey })
      .from(cards)
      .where(inArray(cards.sourceKey, keys))
      .all()
      .map((r) => r.k),
  )
  const fresh = generated.filter((c) => !existing.has(`translation:${c.id}`))
  const due = new Date().toISOString()
  let deckId = 0
  const created: number[] = []

  withTransaction((tx) => {
    const found = tx
      .select()
      .from(decks)
      .where(and(eq(decks.name, DECK_NAME), sameDeckWorkspace(principal.workspaceId)))
      .get()
    // The card's workspace is its deck's, whichever branch supplied the deck (#2421).
    const deck = found
      ? found
      : tx
          .insert(decks)
          .values({ workspaceId: principal.workspaceId, name: DECK_NAME, emoji: '🔀' })
          .returning()
          .get()
    deckId = deck.id
    for (const c of fresh) {
      const validated = validateCardContent('basic', {
        basic: { front: c.prompt, back: `${c.answer}\n\n${c.isomorphismRule}` },
      })
      if (!validated.ok) throw new ApiError(500, `invalid generated card ${c.id}`)
      const row = tx
        .insert(cards)
        .values({
          deckId,
          workspaceId: deck.workspaceId,
          type: 'basic',
          content: validated.data,
          tags: ['representation', problem.id, c.sourceModality, c.targetModality],
          source: 'representation',
          sourceKey: `translation:${c.id}`,
          due,
        })
        .returning()
        .get()
      created.push(row.id)
    }
  })

  if (created.length > 0) eventBus.emit('card.created', { deckId, count: created.length })
  return Response.json(
    { ok: true, deckId, created: created.length, skipped: generated.length - created.length },
    { status: 201 },
  )
})
