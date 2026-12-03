/**
 * Deck presets repository (spec 10.101 RSD-001, DKC-002).
 *
 * One default preset seeded by migration 456, plus any presets a learner names. A deck points at a
 * preset through `decks.preset_id`; the reset act re-points the deck at the default rather than
 * copying values onto it, so a deck that follows a preset follows later edits to it.
 */
import { asc, eq } from 'drizzle-orm'
import { DEFAULT_DECK_OPTIONS, type DeckOptions } from '@learning-hub/core/deck-options/index'
import { getDb, type LearningHubDB } from '../index'
import { deckPresets, decks } from '../schema'
import type { Transaction } from '../transaction'

/** Every function here accepts the shared handle or an open transaction. */
type Db = LearningHubDB | Transaction

export type DeckPresetRow = typeof deckPresets.$inferSelect

/** The option record a preset row carries, in the shape the scheduler and the diff use. */
export function presetOptions(row: DeckPresetRow): DeckOptions {
  return {
    maxReviewsPerDay: row.maxReviewsPerDay ?? null,
    newCardsIgnoreReviewCap: row.newCardsIgnoreReviewCap,
    maxIntervalDays: row.maxIntervalDays ?? null,
    newCardOrder: row.newCardOrder === 'random' ? 'random' : 'added',
    siblingHoldDays: row.siblingHoldDays,
    easyWeekdays: row.easyWeekdays,
  }
}

/** The option record a deck row carries in its own columns (detached values). */
export function deckOwnOptions(row: typeof decks.$inferSelect): DeckOptions {
  return {
    maxReviewsPerDay: row.maxReviewsPerDay ?? null,
    newCardsIgnoreReviewCap: row.newCardsIgnoreReviewCap ?? false,
    maxIntervalDays: row.maxIntervalDays ?? null,
    newCardOrder: row.newCardOrder === 'random' ? 'random' : 'added',
    siblingHoldDays: row.siblingHoldDays ?? 1,
    easyWeekdays: row.easyWeekdays ?? 0,
  }
}

export function listDeckPresets(db: Db = getDb()): DeckPresetRow[] {
  return db.select().from(deckPresets).orderBy(asc(deckPresets.id)).all()
}

/** The preset a reset points at: the one marked default, else the oldest, else null. */
export function defaultDeckPreset(db: Db = getDb()): DeckPresetRow | null {
  const rows = listDeckPresets(db)
  return rows.find((row) => row.isDefault) ?? rows[0] ?? null
}

export function deckPresetById(id: number, db: Db = getDb()): DeckPresetRow | null {
  return db.select().from(deckPresets).where(eq(deckPresets.id, id)).get() ?? null
}

/**
 * The identity a sync recognises for a named preset (migration 533). The name is what the learner
 * sees, so it is what two devices agree on; the seeded default uses the `default` sentinel instead.
 */
export function presetKeyFor(name: string): string {
  return `name:${name.trim().toLowerCase()}`
}

export function createDeckPreset(
  name: string,
  options: DeckOptions,
  db: Db = getDb(),
): DeckPresetRow {
  const now = new Date().toISOString()
  const presetKey = presetKeyFor(name)
  // A second preset with the same name is already a defect, and the key is unique (migration 533),
  // so creating one returns the row that holds the name instead of throwing at the caller.
  const existing = db
    .select()
    .from(deckPresets)
    .where(eq(deckPresets.presetKey, presetKey))
    .get()
  if (existing) return existing
  return db
    .insert(deckPresets)
    .values({
      presetKey,
      name,
      isDefault: false,
      maxReviewsPerDay: options.maxReviewsPerDay,
      newCardsIgnoreReviewCap: options.newCardsIgnoreReviewCap,
      maxIntervalDays: options.maxIntervalDays,
      newCardOrder: options.newCardOrder,
      siblingHoldDays: options.siblingHoldDays,
      easyWeekdays: options.easyWeekdays,
      createdAt: now,
      updatedAt: now,
    })
    .returning()
    .all()[0]!
}

/** Point a deck at a preset, which is what a reset does (RSD-001.1). */
export function attachDeckToPreset(
  deckId: number,
  presetId: number | null,
  db: Db = getDb(),
): void {
  db.update(decks).set({ presetId }).where(eq(decks.id, deckId)).run()
}

/** The options a deck actually schedules by: its preset when attached, its own values otherwise. */
export function effectiveDeckOptions(
  row: typeof decks.$inferSelect,
  db: Db = getDb(),
): DeckOptions {
  const preset = row.presetId == null ? null : deckPresetById(row.presetId, db)
  return preset ? presetOptions(preset) : (deckOwnOptions(row) ?? DEFAULT_DECK_OPTIONS)
}

/** Update a named preset; the seeded default cannot be renamed or edited. */
export function updateDeckPreset(
  id: number,
  name: string,
  options: DeckOptions,
  db: Db = getDb(),
): DeckPresetRow | null {
  const existing = deckPresetById(id, db)
  if (!existing || existing.isDefault) return null
  return (
    db
      .update(deckPresets)
      .set({ name, presetKey: presetKeyFor(name), ...options, updatedAt: new Date().toISOString() })
      .where(eq(deckPresets.id, id))
      .returning()
      .all()[0] ?? null
  )
}
