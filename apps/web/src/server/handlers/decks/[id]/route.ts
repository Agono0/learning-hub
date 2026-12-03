/**
 * /api/decks/[id] — rename/edit or delete a deck (cascades its cards).
 */
import { eq } from 'drizzle-orm'
import { z } from 'zod'
import { fsrsWeightsSchema } from '@learning-hub/core'
import { mergeDeckOptions, type DeckOptions } from '@learning-hub/core/deck-options/index'
import { isDeckColor } from '@learning-hub/core/decks/color'
import {
  resolveDeckRetention,
  validateDeckRetention,
} from '@learning-hub/core/deck-options/retention'
import {
  computeRecordNaturalKey,
  db,
  userSettings,
  cards,
  decks,
  clearNoteBulletCardLinksForDeck,
  logDeletion,
  recordDeletionTombstone,
  withTransaction,
} from '@learning-hub/db'
import { ApiError, readJson, withRoute } from '@/lib/api'
import { requirePrincipal } from '@/lib/auth'

const patchDeckSchema = z.object({
  name: z.string().optional(),
  description: z.string().nullable().optional(),
  emoji: z.string().optional(),
  desiredRetention: z.number().nullable().optional(),
  /** Delayed feedback (Butler & Roediger 2008): grade blind, corrections next session. */
  delayedFeedback: z.boolean().optional(),
  fsrsWeights: fsrsWeightsSchema.nullable().optional(),
  /** Deck options patch (spec 10). Validated by core `mergeDeckOptions`, field by field. */
  options: z.record(z.string(), z.unknown()).optional(),
  /** A palette id from core DECK_COLORS, or null for none (spec 10.100 DCL-001). No custom hex. */
  color: z.string().nullable().optional(),
  /** Whether the deck may leave the app as a file (spec PRK-002). */
  exportable: z.boolean().optional(),
  presetId: z.number().int().positive().nullable().optional(),
})

function parseId(id: string): number {
  const deckId = Number(id)
  if (!Number.isInteger(deckId) || deckId <= 0) throw new ApiError(400, 'invalid id')
  return deckId
}

export const PATCH = withRoute(async (req: Request, ctx: { params: Promise<{ id: string }> }) => {
  requirePrincipal(req)
  const { id } = await ctx.params
  const deckId = parseId(id)
  const body = await readJson(req, patchDeckSchema)
  const [existing] = await db.select().from(decks).where(eq(decks.id, deckId)).limit(1)
  if (!existing) return Response.json({ error: 'not found' }, { status: 404 })
  // Spec 02 SCH-003.1: 0.70 to 0.97 is accepted as typed, anything else is refused with a code the
  // form can point at (it used to be clamped silently). A value at either end carries a warning.
  let retentionWarning: string | null = null
  let desiredRetention = existing.desiredRetention
  if (body.desiredRetention === null) desiredRetention = null
  else if (body.desiredRetention !== undefined) {
    const checked = validateDeckRetention(body.desiredRetention)
    if (!checked.ok)
      return Response.json(
        { error: checked.error, field: 'desiredRetention', min: 0.7, max: 0.97 },
        { status: 400 },
      )
    desiredRetention = checked.value
    retentionWarning = checked.warning
  }
  const fsrsWeights = body.fsrsWeights === undefined ? existing.fsrsWeights : body.fsrsWeights
  const delayedFeedback =
    body.delayedFeedback === undefined ? existing.delayedFeedback : body.delayedFeedback
  // Deck options: validate the patch against the stored record. Changing options only affects
  // future scheduling; no card row is rewritten here (MXI-001 rule 5, EZD-001 rule 3).
  let optionColumns: Partial<typeof decks.$inferInsert> = {}
  if (body.options) {
    const current: DeckOptions = {
      maxReviewsPerDay: existing.maxReviewsPerDay,
      newCardsIgnoreReviewCap: existing.newCardsIgnoreReviewCap ?? false,
      maxIntervalDays: existing.maxIntervalDays,
      newCardOrder: existing.newCardOrder === 'random' ? 'random' : 'added',
      siblingHoldDays: existing.siblingHoldDays ?? 1,
      easyWeekdays: existing.easyWeekdays ?? 0,
    }
    const merged = mergeDeckOptions(current, body.options)
    if (!merged.ok)
      return Response.json({ error: merged.error, field: merged.field }, { status: 400 })
    optionColumns = { ...merged.options }
  }
  if (body.color !== undefined && body.color !== null && !isDeckColor(body.color)) {
    return Response.json({ error: 'colour must come from the palette' }, { status: 400 })
  }
  const color = body.color === undefined ? existing.color : body.color
  const exportable = body.exportable === undefined ? existing.exportable : body.exportable
  const [deck] = await db
    .update(decks)
    .set({
      name: body.name?.trim() || existing.name,
      description: body.description !== undefined ? body.description : existing.description,
      emoji: body.emoji ?? existing.emoji,
      desiredRetention,
      delayedFeedback,
      fsrsWeights,
      color,
      exportable,
      presetId:
        body.presetId === undefined ? (body.options ? null : existing.presetId) : body.presetId,
      ...optionColumns,
    })
    .where(eq(decks.id, deckId))
    .returning()
  const [settings] = await db
    .select({ desiredRetention: userSettings.desiredRetention })
    .from(userSettings)
    .where(eq(userSettings.id, 'default'))
    .limit(1)
  const retention = resolveDeckRetention(deck?.desiredRetention, settings?.desiredRetention)
  return Response.json({ ok: true, deck, retention, retentionWarning })
})

export const DELETE = withRoute(async (req: Request, ctx: { params: Promise<{ id: string }> }) => {
  requirePrincipal(req)
  const { id } = await ctx.params
  const deckId = parseId(id)

  const [existing] = await db.select().from(decks).where(eq(decks.id, deckId)).limit(1)
  if (!existing) return Response.json({ error: 'not found' }, { status: 404 })

  const nk = computeRecordNaturalKey('decks', { name: existing.name })
  withTransaction((tx) => {
    // The deck's cards go with it, and any note bullet that named one of them stops naming it.
    // `note_bullets.card_id` is not a foreign key, so the delete below would leave the chip behind.
    clearNoteBulletCardLinksForDeck(tx, deckId)
    tx.delete(cards).where(eq(cards.deckId, deckId)).run()
    tx.delete(decks).where(eq(decks.id, deckId)).run()
  })
  if (nk) recordDeletionTombstone('decks', nk)
  // HIS-073: deck deletes are hard deletes with no trash entry, so the row is permanent.
  logDeletion({ itemType: 'deck', itemId: String(deckId), title: existing.name, permanent: true })

  return Response.json({ ok: true })
})
