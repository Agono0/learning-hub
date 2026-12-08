/**
 * /api/decks/[id]/reset-settings — the way back from a deck whose options drifted (spec 10.101
 * RSD-001).
 *
 * The act re-points the deck at the default preset and names every differing value with both sides
 * first, so the confirm lists changes rather than a vague promise. It touches settings only: no
 * card's scheduling state, no tags, no notes. A deck already on the default says nothing is wrong
 * instead of writing a change that changes nothing. The previous values are kept for the undo.
 */
import { desc, eq } from 'drizzle-orm'
import { resetDecision } from '@learning-hub/core/deck-options/preset'
import { db } from '@learning-hub/db/client'
import {
  attachDeckToPreset,
  deckOwnOptions,
  deckPresetById,
  defaultDeckPreset,
  presetOptions,
} from '@learning-hub/db/repos/deck-presets'
import { deckSettingsUndos, decks } from '@learning-hub/db/schema/01-content'
import { withTransaction } from '@learning-hub/db/transaction'
import { withRoute } from '@/lib/api'
import { requirePrincipal } from '@/lib/auth'
import { requireDeckRowInCallerWorkspace } from '@/server/deck-scope'

export const access = {
  public: false,
  scope: 'workspace-member',
  capabilities: ['content.create', 'content.read'],
} as const

const UNDO_WINDOW_MS = 10 * 60 * 1000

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

  const deck = db.select().from(decks).where(eq(decks.id, deckId)).get()
  if (!deck) return Response.json({ error: 'not found' }, { status: 404 })
  // The id in the path names the deck, not a workspace: a key's pin has nothing to compare here.
  requireDeckRowInCallerWorkspace(principal, deck.workspaceId)

  const preset = defaultDeckPreset()
  if (!preset) return Response.json({ error: 'no default preset' }, { status: 409 })

  const current = deckOwnOptions(deck)
  const next = presetOptions(preset)
  const decision = resetDecision(current, next)
  if (decision.changesNothing) {
    return Response.json({ ok: true, changesNothing: true, changes: [] })
  }

  // Keep the way back before anything moves (RSD-001.7), then re-point and match the preset's
  // values so today's readers agree with what the confirm promised.
  // The way back, the pointer and the values move together or not at all: a deck left pointing at a
  // preset with its old values, or holding the new values with no undo row, is worse than an error.
  withTransaction((tx) => {
    tx.insert(deckSettingsUndos)
      .values({
        deckId,
        workspaceId: deck.workspaceId,
        previous: current as unknown as Record<string, unknown>,
        presetIdBefore: deck.presetId ?? null,
        createdAt: new Date().toISOString(),
      })
      .run()
    attachDeckToPreset(deckId, preset.id, tx)
    tx.update(decks)
      .set({
        maxReviewsPerDay: next.maxReviewsPerDay,
        newCardsIgnoreReviewCap: next.newCardsIgnoreReviewCap,
        maxIntervalDays: next.maxIntervalDays,
        newCardOrder: next.newCardOrder,
        siblingHoldDays: next.siblingHoldDays,
        easyWeekdays: next.easyWeekdays,
      })
      .where(eq(decks.id, deckId))
      .run()
  })

  return Response.json({
    ok: true,
    changesNothing: false,
    changes: decision.changes,
    presetId: preset.id,
    presetName: deckPresetById(preset.id)?.name ?? preset.name,
    undoWindowMinutes: UNDO_WINDOW_MS / 60000,
  })
})

/** The newest reset's previous values, or nothing when the window has passed. */
export const GET = withRoute(async (req: Request, ctx: { params: Promise<{ id: string }> }) => {
  const principal = await requirePrincipal(req, { capability: 'content.read' })
  const { id } = await ctx.params
  const deckId = parseId(id)
  if (deckId === null) return Response.json({ error: 'bad id' }, { status: 400 })
  // Whether a deck has a reset to undo is a fact about the deck's workspace, so the seat is asked
  // for here too rather than answering for a deck the caller cannot reach.
  const deck = db
    .select({ workspaceId: decks.workspaceId })
    .from(decks)
    .where(eq(decks.id, deckId))
    .get()
  if (!deck) return Response.json({ error: 'not found' }, { status: 404 })
  requireDeckRowInCallerWorkspace(principal, deck.workspaceId)
  const row = latestUndo(deckId)
  return Response.json({ undoable: row !== null })
})

export function latestUndo(deckId: number) {
  // Newest first in SQL, one row back: the index on (deck_id, created_at) carries both the filter
  // and the order, where this used to read every undo row for the deck and sort them here.
  const [newest] = db
    .select()
    .from(deckSettingsUndos)
    .where(eq(deckSettingsUndos.deckId, deckId))
    .orderBy(desc(deckSettingsUndos.createdAt))
    .limit(1)
    .all()
  if (!newest) return null
  const age = Date.now() - Date.parse(newest.createdAt)
  return age <= UNDO_WINDOW_MS ? newest : null
}
