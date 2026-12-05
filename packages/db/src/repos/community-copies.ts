/**
 * Copies of a listed item (spec SOC-703). The rules live in `@learning-hub/core/community`; this
 * file reads and writes `community_copies` and keeps `community_items.copy_count` honest: one row
 * per copier, so copying twice does not inflate the author's count. A copy is the copier's own and
 * never writes back to the original, and a withdrawn original leaves the copy readable with a notice.
 */
import { and, desc, eq } from 'drizzle-orm'
import {
  copyWithinLimit,
  countRisesOnce,
  creditForOwnView,
  creditLine,
  isListed,
  withdrawnNotice,
  type ItemState,
} from '@learning-hub/core/community'
import { getDb, type LearningHubDB } from '../client'
import { communityCopies, communityItems } from '../schema'

export type CopyError =
  { code: 'not_found' } | { code: 'not_listed' } | { code: 'not_copier' } | { code: 'library_full' }

export interface CopyView {
  id: string
  itemId: string
  deckId: string
  author: string
  kind: string
  credit: string | null
  creditVisible: boolean
  withdrawn: boolean
  createdAt: number
}

function newCopyId(): string {
  const b = new Uint8Array(6)
  globalThis.crypto.getRandomValues(b)
  return `cc_${Array.from(b, (x) => x.toString(16).padStart(2, '0')).join('')}`
}

function toView(
  row: typeof communityCopies.$inferSelect,
  original: { author: string; kind: string; state: string },
): CopyView {
  const credit = { author: original.author, itemId: row.itemId, kind: original.kind }
  return {
    id: row.id,
    itemId: row.itemId,
    deckId: row.deckId,
    author: original.author,
    kind: original.kind,
    credit: creditForOwnView(credit, row.creditVisible === 1) ?? creditLine(credit),
    creditVisible: row.creditVisible === 1,
    withdrawn: withdrawnNotice(original.state as ItemState) !== null,
    createdAt: row.createdAt,
  }
}

/**
 * Copies a listed item into the copier's own library. A second copy of the same item returns the
 * first and leaves the author's count alone.
 */
export function copyItem(
  input: { itemId: string; copier: string; deckId: string; limit?: number },
  now: number,
  database?: LearningHubDB,
): { ok: true; copy: CopyView; newCopy: boolean } | { ok: false; error: CopyError } {
  const db = database ?? getDb()
  const item = db.select().from(communityItems).where(eq(communityItems.id, input.itemId)).get()
  if (!item) return { ok: false, error: { code: 'not_found' } }
  if (!isListed(item.state as ItemState)) return { ok: false, error: { code: 'not_listed' } }
  const existing = db
    .select()
    .from(communityCopies)
    .where(and(eq(communityCopies.itemId, input.itemId), eq(communityCopies.copier, input.copier)))
    .get()
  if (existing) return { ok: true, copy: toView(existing, item), newCopy: false }
  if (input.limit !== undefined) {
    const mine = db
      .select()
      .from(communityCopies)
      .where(eq(communityCopies.copier, input.copier))
      .all()
    if (!copyWithinLimit(mine.length, input.limit))
      return { ok: false, error: { code: 'library_full' } }
  }
  const row: typeof communityCopies.$inferInsert = {
    id: newCopyId(),
    itemId: input.itemId,
    copier: input.copier,
    deckId: input.deckId,
    creditVisible: 1,
    withdrawnNotice: 0,
    createdAt: now,
  }
  db.insert(communityCopies).values(row).run()
  if (countRisesOnce(false)) {
    db.update(communityItems)
      .set({ copyCount: item.copyCount + 1, updatedAt: now })
      .where(eq(communityItems.id, input.itemId))
      .run()
  }
  return { ok: true, copy: toView(row as typeof communityCopies.$inferSelect, item), newCopy: true }
}

/** The copier's own copies, newest first, each with its credit and any withdrawn notice. */
export function copiesOf(copier: string, database?: LearningHubDB): CopyView[] {
  const db = database ?? getDb()
  const rows = db
    .select()
    .from(communityCopies)
    .where(eq(communityCopies.copier, copier))
    .orderBy(desc(communityCopies.createdAt))
    .all()
  return rows.flatMap((row) => {
    const item = db.select().from(communityItems).where(eq(communityItems.id, row.itemId)).get()
    return item ? [toView(row, item)] : []
  })
}

/** Hiding the credit hides it from the copier's own view only; a share still names the author. */
export function setCreditVisible(
  input: { id: string; copier: string; visible: boolean },
  database?: LearningHubDB,
): { ok: true } | { ok: false; error: CopyError } {
  const db = database ?? getDb()
  const row = db.select().from(communityCopies).where(eq(communityCopies.id, input.id)).get()
  if (!row) return { ok: false, error: { code: 'not_found' } }
  if (row.copier !== input.copier) return { ok: false, error: { code: 'not_copier' } }
  db.update(communityCopies)
    .set({ creditVisible: input.visible ? 1 : 0 })
    .where(eq(communityCopies.id, input.id))
    .run()
  return { ok: true }
}

/** Deleting an account takes its copies with it and puts the author's count back. */
export function deleteCopiesFor(copier: string, database?: LearningHubDB): number {
  const db = database ?? getDb()
  const rows = db.select().from(communityCopies).where(eq(communityCopies.copier, copier)).all()
  for (const row of rows) {
    const item = db.select().from(communityItems).where(eq(communityItems.id, row.itemId)).get()
    if (item) {
      db.update(communityItems)
        .set({ copyCount: Math.max(0, item.copyCount - 1) })
        .where(eq(communityItems.id, row.itemId))
        .run()
    }
  }
  db.delete(communityCopies).where(eq(communityCopies.copier, copier)).run()
  return rows.length
}

/**
 * Copies of one author's items, counted per item per day (MKT-800).
 *
 * A copy row is the install record this device keeps: `created_at` is when it arrived, and a copy
 * that is still present is an install that is still there. The publisher view reads this, so the
 * numbers are the rows themselves and not a separate counter that could drift from them.
 */
export function installsByDayForAuthor(
  author: string,
  database?: LearningHubDB,
): { itemId: string; day: string; count: number }[] {
  const db = database ?? getDb()
  const rows = db
    .select({ itemId: communityCopies.itemId, createdAt: communityCopies.createdAt })
    .from(communityCopies)
    .innerJoin(communityItems, eq(communityCopies.itemId, communityItems.id))
    .where(eq(communityItems.author, author))
    .all()
  const counts = new Map<string, number>()
  for (const row of rows) {
    const day = new Date(row.createdAt).toISOString().slice(0, 10)
    const key = `${row.itemId}\u0000${day}`
    counts.set(key, (counts.get(key) ?? 0) + 1)
  }
  return [...counts.entries()]
    .map(([key, count]) => {
      const [itemId, day] = key.split('\u0000')
      return { itemId, day, count }
    })
    .sort((a, b) => a.day.localeCompare(b.day))
}

/** Installs and distinct copiers per item, for the workspace usage report (MKT-504). */
export function usageByItem(
  database?: LearningHubDB,
): { itemId: string; installs: number; activeUsers: number }[] {
  const db = database ?? getDb()
  const rows = db
    .select({ itemId: communityCopies.itemId, copier: communityCopies.copier })
    .from(communityCopies)
    .all()
  const perItem = new Map<string, { installs: number; copiers: Set<string> }>()
  for (const row of rows) {
    const entry = perItem.get(row.itemId) ?? { installs: 0, copiers: new Set<string>() }
    entry.installs += 1
    entry.copiers.add(row.copier)
    perItem.set(row.itemId, entry)
  }
  return [...perItem.entries()]
    .map(([itemId, entry]) => ({
      itemId,
      installs: entry.installs,
      activeUsers: entry.copiers.size,
    }))
    .sort((a, b) => b.installs - a.installs)
}
