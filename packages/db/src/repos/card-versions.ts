/**
 * A card's content history (spec 10.106 CVH-001, CVH-002). The rules live in
 * `@learning-hub/core/cards/versions`; this file writes, caps, lists and restores.
 *
 * Recording a version never touches a scheduling column, and a restore is an ordinary content edit
 * that records itself first: stability, difficulty and the due date survive it exactly as they
 * survive any wording change.
 */
import { desc, eq } from 'drizzle-orm'
import type { CardFormat } from '@learning-hub/core/types'
import { VERSION_CAP, trimVersions, type VersionSource } from '@learning-hub/core/cards/versions'
import { getDb, type LearningHubDB } from '../client'
import { withTransaction } from '../transaction'
import { cardContentVersions, cards, decks } from '../schema'

export interface RecordVersionInput {
  cardId: number
  content: unknown
  format: CardFormat
  source: VersionSource
  author?: string | null
  createdAt?: string
  database?: LearningHubDB
}

export function recordCardVersion(input: RecordVersionInput): number {
  const db = input.database ?? getDb()
  const createdAt = input.createdAt ?? new Date().toISOString()
  // A version belongs to a card, and a card's workspace is its deck's.
  const card = db
    .select({ deckId: cards.deckId })
    .from(cards)
    .where(eq(cards.id, input.cardId))
    .get()
  const workspaceId = card
    ? (db
        .select({ workspaceId: decks.workspaceId })
        .from(decks)
        .where(eq(decks.id, card.deckId))
        .get()?.workspaceId ?? null)
    : null
  const [row] = db
    .insert(cardContentVersions)
    .values({
      cardId: input.cardId,
      workspaceId,
      author: input.author ?? null,
      content: input.content as never,
      format: input.format,
      source: input.source,
      createdAt,
    })
    .returning()
    .all()
  const all = db
    .select({ id: cardContentVersions.id, createdAt: cardContentVersions.createdAt })
    .from(cardContentVersions)
    .where(eq(cardContentVersions.cardId, input.cardId))
    .orderBy(desc(cardContentVersions.createdAt))
    .all()
  const keep = new Set(trimVersions(all, VERSION_CAP).map((version) => version.id))
  for (const version of all) {
    if (!keep.has(version.id)) {
      db.delete(cardContentVersions).where(eq(cardContentVersions.id, version.id)).run()
    }
  }
  return row!.id
}

export function listCardVersions(cardId: number, options: { database?: LearningHubDB } = {}) {
  const db = options.database ?? getDb()
  return db
    .select()
    .from(cardContentVersions)
    .where(eq(cardContentVersions.cardId, cardId))
    .orderBy(desc(cardContentVersions.createdAt), desc(cardContentVersions.id))
    .all()
}

/**
 * Restore a version: the current content is recorded as a `restore` version, then the card's
 * content and format become the old version's. No scheduling column is read or written.
 */
export function restoreCardVersion(
  cardId: number,
  versionId: number,
  options: { database?: LearningHubDB; author?: string | null } = {},
): { ok: boolean; card?: typeof cards.$inferSelect } {
  const db = options.database ?? getDb()
  return withTransaction((tx) => {
    const [version] = tx
      .select()
      .from(cardContentVersions)
      .where(eq(cardContentVersions.id, versionId))
      .all()
    if (!version || version.cardId !== cardId) return { ok: false }
    const [card] = tx.select().from(cards).where(eq(cards.id, cardId)).all()
    if (!card) return { ok: false }
    const restoredDeck = tx
      .select({ workspaceId: decks.workspaceId })
      .from(decks)
      .where(eq(decks.id, card.deckId))
      .get()
    tx.insert(cardContentVersions)
      .values({
        cardId,
        workspaceId: restoredDeck?.workspaceId ?? null,
        author: options.author ?? null,
        content: card.content as never,
        format: card.type,
        source: 'restore',
        createdAt: new Date().toISOString(),
      })
      .run()
    const [updated] = tx
      .update(cards)
      .set({ content: version.content as never, type: version.format })
      .where(eq(cards.id, cardId))
      .returning()
      .all()
    return { ok: true, card: updated }
  }, db)
}
