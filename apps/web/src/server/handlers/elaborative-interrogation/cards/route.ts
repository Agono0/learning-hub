/**
 * /api/elaborative-interrogation/cards: file an EI bank into the review engine (#2245).
 *
 * The studio grades every answer, and the grade already has a consequence it keeps on the device:
 * `updateState` turns it into `intervalDays` and `dueDay`. What the studio never did was give the
 * review engine anything to read, so a learner could work the whole bank and the session that
 * followed behaved as if the bank did not exist.
 *
 * POST { facts, states } files one card per fact in the "elaborative-interrogation" deck, due on the
 * day that fact's own state says - the studio's scheduler, not a second one computed here. The card
 * asks the question the studio would ask next and names the key terms the answer should touch. The
 * learner's prose is not stored anywhere, so the card cannot show it back; that is why the back
 * carries the rubric's terms rather than an answer.
 *
 * `sourceKey` = `elaborative:<fact id>`. Filing the same bank again MOVES the cards already filed
 * rather than adding a second copy, which is the point: answering a fact again changes its due day.
 */
import { and, eq, inArray } from 'drizzle-orm'
import { z } from 'zod'
import { db } from '@learning-hub/db/client'
import { cards, decks } from '@learning-hub/db/schema/01-content'
import { withTransaction } from '@learning-hub/db/transaction'
import { eventBus } from '@learning-hub/core/events'
import { validateCardContent } from '@learning-hub/core/cards'
import {
  buildPrompt,
  eiFactSchema,
  eiFactStateSchema,
  initialState,
  nextStyle,
} from '@learning-hub/core/elaborative-interrogation'
import { ApiError, readJson, withRoute } from '@/lib/api'
import { requirePrincipal } from '@/lib/auth'
import { inCallerWorkspace, sameDeckWorkspace } from '@/server/deck-scope'

export const access = { public: false, scope: 'actor', capability: 'content.edit' } as const

// The deck row stores this id, never a display name: the list draws it through the catalog
// so an Arabic reader sees an Arabic name and the row is not language.
const DECK_ID = 'elaborative-interrogation'
const SOURCE = 'elaborative-interrogation'
const KEY_PREFIX = 'elaborative:'
const DAY_MS = 86_400_000

const bodySchema = z.object({
  facts: z.array(eiFactSchema).min(1).max(200),
  states: z.array(eiFactStateSchema).max(200).default([]),
})

/**
 * The state's `dueDay` is a day number - days since the epoch - the same arithmetic the studio uses
 * for `today` (`Math.floor(Date.now() / 86_400_000)`), so it converts back exactly. A fact that has
 * never been answered carries no due day and is due now, which is what a first look at it should be.
 */
function dueFor(dueDay: number): string {
  if (dueDay <= 0) return new Date().toISOString()
  return new Date(dueDay * DAY_MS).toISOString()
}

export const POST = withRoute(async (req: Request) => {
  const principal = requirePrincipal(req, { capability: 'content.edit' })
  const body = await readJson(req, bodySchema)
  const states = new Map(body.states.map((s) => [s.factId, s]))
  const keys = body.facts.map((f) => `${KEY_PREFIX}${f.id}`)
  const existing = new Map(
    db
      .select({ id: cards.id, k: cards.sourceKey })
      .from(cards)
      .where(
        and(
          inCallerWorkspace(cards.workspaceId, principal.workspaceId),
          inArray(cards.sourceKey, keys),
        ),
      )
      .all()
      .map((r) => [r.k, r.id] as const),
  )

  let deckId = 0
  let created = 0
  let updated = 0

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

    for (const fact of body.facts) {
      const state = states.get(fact.id) ?? initialState(fact)
      const prompt = buildPrompt(fact, nextStyle(state))
      const back =
        fact.keyTerms.length > 0
          ? `**Statement:** ${fact.statement}\n\n**Your explanation should touch:** ${fact.keyTerms.join(', ')}`
          : `**Statement:** ${fact.statement}`
      const validated = validateCardContent('basic', { basic: { front: prompt.text, back } })
      if (!validated.ok) throw new ApiError(400, `invalid card for fact ${fact.id}`)
      const due = dueFor(state.dueDay)
      const key = `${KEY_PREFIX}${fact.id}`
      const id = existing.get(key)
      if (id === undefined) {
        tx.insert(cards)
          .values({
            deckId,
            workspaceId: deck.workspaceId,
            type: 'basic',
            content: validated.data,
            tags: ['elaborative-interrogation', ...fact.keyTerms.slice(0, 4)],
            source: SOURCE,
            sourceKey: key,
            due,
          })
          .run()
        created++
      } else {
        // Answering a fact again moves it: the due day is the scheduler's answer to that attempt,
        // and the statement or its key terms may have been edited since the card was filed.
        tx.update(cards).set({ content: validated.data, due }).where(eq(cards.id, id)).run()
        updated++
      }
    }
  })

  if (created > 0) eventBus.emit('card.created', { deckId, count: created })
  return Response.json({ ok: true, deckId, created, updated }, { status: 201 })
})
