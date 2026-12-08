/**
 * /api/decks/[id]/reset-settings/undo — putting a deck's settings back (spec 10.101 RSD-001.7).
 *
 * The undo restores the values the deck carried before the reset, and the preset it pointed at, so a
 * misclick costs a click rather than a re-tuned deck. It only works inside the short window the
 * confirm promised; after that the row is stale and the act is a fresh tuning, not an undo.
 */
import { eq } from 'drizzle-orm'
import { db } from '@learning-hub/db/client'
import { attachDeckToPreset } from '@learning-hub/db/repos/deck-presets'
import { deckSettingsUndos, decks } from '@learning-hub/db/schema/01-content'
import { withTransaction } from '@learning-hub/db/transaction'
import type { DeckOptions } from '@learning-hub/core/deck-options/index'
import { withRoute } from '@/lib/api'
import { requirePrincipal } from '@/lib/auth'
import { requireDeckRowInCallerWorkspace } from '@/server/deck-scope'
import { latestUndo } from '../route'

export const access = {
  public: false,
  scope: 'workspace-member',
  capability: 'content.create',
} as const

const parseId = (raw: string) => {
  const id = Number.parseInt(raw, 10)
  return Number.isFinite(id) && id > 0 ? id : null
}

export const POST = withRoute(async (req: Request, ctx: { params: Promise<{ id: string }> }) => {
  // Access: the owner principal, first, before the deck is even looked up.
  const principal = await requirePrincipal(req, { capability: 'content.create' })
  const { id } = await ctx.params
  const deckId = parseId(id)
  if (deckId === null) return Response.json({ error: 'bad id' }, { status: 400 })

  const deck = db
    .select({ workspaceId: decks.workspaceId })
    .from(decks)
    .where(eq(decks.id, deckId))
    .get()
  if (!deck) return Response.json({ error: 'not found' }, { status: 404 })
  // The id in the path names the deck, not a workspace: the seat is checked on the deck's own
  // workspace, the way the reset this undoes already does. Restoring settings is a write to the
  // deck, so an unchecked id would let a caller in another workspace write this one (#6433).
  requireDeckRowInCallerWorkspace(principal, deck.workspaceId)

  const undo = latestUndo(deckId)
  if (!undo) return Response.json({ error: 'nothing to undo' }, { status: 404 })

  const previous = undo.previous as unknown as DeckOptions
  // Restoring the values, the pointer and the spent undo row is one act: a half-restored deck that
  // has also lost its way back is the worst of both states.
  withTransaction((tx) => {
    tx.update(decks)
      .set({
        maxReviewsPerDay: previous.maxReviewsPerDay ?? null,
        newCardsIgnoreReviewCap: previous.newCardsIgnoreReviewCap ?? false,
        maxIntervalDays: previous.maxIntervalDays ?? null,
        newCardOrder: previous.newCardOrder === 'random' ? 'random' : 'added',
        siblingHoldDays: previous.siblingHoldDays ?? 1,
        easyWeekdays: previous.easyWeekdays ?? 0,
      })
      .where(eq(decks.id, deckId))
      .run()
    attachDeckToPreset(deckId, undo.presetIdBefore ?? null, tx)
    tx.delete(deckSettingsUndos).where(eq(deckSettingsUndos.id, undo.id)).run()
  })

  return Response.json({ ok: true, restored: previous })
})
