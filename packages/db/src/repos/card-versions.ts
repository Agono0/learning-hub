/**
 * A card's content history (spec 10.106 CVH-001, CVH-002). The rules live in
 * `@learning-hub/core/cards/versions`; this file writes, caps, lists and restores.
 *
 * Recording a version never touches a scheduling column, and a restore is an ordinary content edit
 * that records itself first: stability, difficulty and the due date survive it exactly as they
 * survive any wording change.
 */
import { desc, eq } from 'drizzle-orm'
import { isCardFormat } from '@learning-hub/core/cards'
import { VERSION_CAP, trimVersions, type VersionSource } from '@learning-hub/core/cards/versions'
import { getDb, withTransaction, type LearningHubDB } from '../index'
import { cardContentVersions, cards } from '../schema'

export interface RecordVersionInput {
  cardId: number
  content: unknown
  format: string
  source: VersionSource
  author?: string | null
  createdAt?: string
  database?: LearningHubDB
}

export function recordCardVersion(input: RecordVersionInput): number {
  const db = input.database ?? getDb()
  const createdAt = input.createdAt ?? new Date().toISOString()
  const [row] = db
    .insert(cardContentVersions)
    .values({
      cardId: input.cardId,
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
    // `format` is a plain text column, so a stored value is a string until it is
    // narrowed. An unrecognised format is refused rather than written onto the
    // card, whose type column only accepts the formats this build can render.
    if (!isCardFormat(version.format)) return { ok: false }
    const [card] = tx.select().from(cards).where(eq(cards.id, cardId)).all()
    if (!card) return { ok: false }
    tx.insert(cardContentVersions)
      .values({
        cardId,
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
