/**
 * /api/sessions/custom — the count a custom session would yield, and the cards it would run over
 * (spec 10.107 CSM-001).
 *
 * The builder asks this before it starts anything, so the learner sees "twelve cards" or "four
 * hundred" before committing. Suspended cards stay out unless the request says otherwise, because
 * suspension is a promise, and a source that yields nothing answers with a count of zero rather than
 * an empty session.
 */
import { and, eq, inArray, type SQL } from 'drizzle-orm'
import { z } from 'zod'
import {
  CUSTOM_SESSION_ORDERS,
  CUSTOM_SESSION_STATES,
  buildCustomSelection,
} from '@learning-hub/core/study-session/custom-selection'
import { db } from '@learning-hub/db/client'
import { cards, decks } from '@learning-hub/db/schema/01-content'
import { readJson, withRoute } from '@/lib/api'
import { requirePrincipal } from '@/lib/auth'
import { requireDeckInWorkspace, sameDeckWorkspace } from '@/server/deck-scope'

export const access = {
  public: false,
  scope: 'workspace-member',
  capability: 'session.manage',
} as const

const requestSchema = z.object({
  deckIds: z.array(z.number().int().positive()).max(50).optional(),
  tags: z.array(z.string().min(1)).max(20).optional(),
  state: z.enum(CUSTOM_SESSION_STATES),
  order: z.enum(CUSTOM_SESSION_ORDERS),
  size: z.number().int().min(0).max(9999),
  includeSuspended: z.boolean().optional(),
})

export const POST = withRoute(async (req: Request) => {
  const principal = requirePrincipal(req, { capability: 'session.manage' })
  const body = await readJson(req, requestSchema)

  // A deck the builder names is the caller's (#2421).
  for (const deckId of body.deckIds ?? []) requireDeckInWorkspace(deckId, principal.workspaceId)

  // And the cards the builder counts are the caller's: a card belongs to a deck, so the deck's
  // workspace is the scope. Before this the read took every card in the install.
  const filters: SQL[] = [sameDeckWorkspace(principal.workspaceId)]
  if (body.deckIds?.length) filters.push(inArray(cards.deckId, body.deckIds))
  const rows = db
    .select({ card: cards })
    .from(cards)
    .innerJoin(decks, eq(cards.deckId, decks.id))
    .where(and(...filters))
    .limit(5000)
    .all()
    .map((row) => row.card)

  const scoped = body.tags?.length
    ? rows.filter((row) => body.tags!.every((tag) => row.tags.includes(tag)))
    : rows

  const selection = buildCustomSelection(
    scoped.map((row) => ({
      id: row.id,
      state: row.state,
      due: row.due,
      createdAt: row.createdAt ?? null,
      lapses: row.lapses ?? null,
      stability: row.stability ?? null,
      suspended: row.suspended ?? false,
    })),
    body,
  )

  return Response.json({
    count: selection.count,
    opensEmpty: selection.count === 0,
    cardIds: selection.cards.map((card) => card.id),
  })
})
