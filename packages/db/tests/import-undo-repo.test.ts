/**
 * Import undo (spec 17.70 IRS-002) against a real database: what is counted, what is deleted,
 * what survives, and that the deck delete leaves a sync tombstone.
 */
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { beforeEach, describe, expect, it } from 'vitest'
import { eq } from 'drizzle-orm'
import {
  cards,
  decks,
  importUndoRepo,
  initDb,
  listTombstones,
  revlog,
  setDb,
  type LearningHubDB,
} from '../src/index'

let db: LearningHubDB
const now = new Date('2026-12-03T10:00:00Z')
/** Seeds are numbered (the first is "import 2") so several imports in one test never share a deck name or revlog id. */
let seedCounter = 0

beforeEach(async () => {
  db = await initDb({ path: join(mkdtempSync(join(tmpdir(), 'iundo-')), 'db.sqlite') })
  setDb(db)
  seedCounter = 0
})

/** An import deck with `n` cards; the first `reviewed` have a review log row and a rep counted. */
function seedImport(n: number, reviewed: number, description = 'Imported (json) on 2026-12-01') {
  const deck = db
    .insert(decks)
    .values({ name: `Biology (import ${++seedCounter + 1})`, description })
    .returning()
    .all()[0]!
  const ids: number[] = []
  for (let i = 0; i < n; i++) {
    const isReviewed = i < reviewed
    const card = db
      .insert(cards)
      .values({
        deckId: deck.id,
        type: 'basic',
        content: { basic: { front: `Q${i}`, back: `A${i}` } },
        due: now.toISOString(),
        reps: isReviewed ? 1 : 0,
      })
      .returning()
      .all()[0]!
    ids.push(card.id)
    if (isReviewed) {
      db.insert(revlog)
        .values({
          id: now.getTime() + seedCounter * 1000 + i,
          cardId: card.id,
          rating: 3,
          state: 0,
          elapsedDays: 0,
          scheduledDays: 1,
          timeMs: 1000,
          reviewedAt: now.toISOString(),
        })
        .run()
    }
  }
  return { deckId: deck.id, ids }
}

const cardCount = () => db.select().from(cards).all().length

describe('previewImportUndo', () => {
  it('names the deck, counts its cards and reviewed cards, and offers keep-or-delete', () => {
    const { deckId } = seedImport(5, 2)
    const p = importUndoRepo.previewImportUndo(deckId, { db, now })!
    expect(p).toMatchObject({ deckName: 'Biology (import 2)', cardCount: 5, reviewedCount: 2 })
    expect(p.plan).toMatchObject({ allowed: true, choice: 'keep-or-delete' })
  })

  it('offers a plain delete with no reviews and refuses an edited deck', () => {
    const clean = seedImport(3, 0)
    expect(importUndoRepo.previewImportUndo(clean.deckId, { db, now })!.plan).toMatchObject({
      allowed: true,
      choice: 'delete',
    })
    const edited = seedImport(3, 0, 'My own deck now')
    expect(importUndoRepo.previewImportUndo(edited.deckId, { db, now })!.plan).toEqual({
      allowed: false,
      reason: 'not-an-import',
    })
  })

  it('is null for a deck that does not exist', () => {
    expect(importUndoRepo.previewImportUndo(9999, { db, now })).toBeNull()
  })
})

describe('undoImport', () => {
  it('removes the deck and every card when nothing was reviewed', () => {
    const { deckId } = seedImport(4, 0)
    const r = importUndoRepo.undoImport({ workspaceId: null }, deckId, 'delete-all', { db, now })
    expect(r).toMatchObject({ ok: true, removed: 4, kept: 0, keptDeckId: null })
    expect(db.select().from(decks).where(eq(decks.id, deckId)).all()).toHaveLength(0)
    expect(cardCount()).toBe(0)
  })

  it('keeps reviewed cards in "Kept from import" and removes the rest', () => {
    const { deckId, ids } = seedImport(5, 2)
    const r = importUndoRepo.undoImport({ workspaceId: null }, deckId, 'keep-reviewed', { db, now })
    expect(r).toMatchObject({ ok: true, removed: 3, kept: 2 })
    const kept = db.select().from(decks).where(eq(decks.name, 'Kept from import')).all()
    expect(kept).toHaveLength(1)
    const survivors = db.select().from(cards).all()
    expect(survivors.map((c) => c.id).sort()).toEqual([ids[0], ids[1]].sort())
    expect(survivors.every((c) => c.deckId === kept[0]!.id)).toBe(true)
    // Their review history is untouched.
    expect(db.select().from(revlog).all()).toHaveLength(2)
  })

  it('delete-all removes reviewed cards but never deletes a review log row (append-only)', () => {
    const { deckId } = seedImport(3, 3)
    const before = db.select().from(revlog).all()
    expect(before.length).toBeGreaterThan(0)
    const r = importUndoRepo.undoImport({ workspaceId: null }, deckId, 'delete-all', { db, now })
    expect(r).toMatchObject({ ok: true, removed: 3, kept: 0 })
    expect(cardCount()).toBe(0)
    expect(db.select().from(revlog).all()).toEqual(before)
  })

  it('reuses an existing "Kept from import" deck on a second undo', () => {
    const a = seedImport(2, 1)
    importUndoRepo.undoImport({ workspaceId: null }, a.deckId, 'keep-reviewed', { db, now })
    const b = seedImport(2, 1)
    importUndoRepo.undoImport({ workspaceId: null }, b.deckId, 'keep-reviewed', { db, now })
    expect(db.select().from(decks).where(eq(decks.name, 'Kept from import')).all()).toHaveLength(1)
  })

  it('writes a sync tombstone for the deleted deck', () => {
    const { deckId } = seedImport(1, 0)
    importUndoRepo.undoImport({ workspaceId: null }, deckId, 'delete-all', { db, now })
    const keys = listTombstones({ tableName: 'decks' }).map((t) => t.recordKey)
    expect(keys).toContain('name:Biology (import 2)')
  })

  it('finds a renamed deck by id and says so when the window has closed or it is not an import', () => {
    const renamed = seedImport(1, 0)
    db.update(decks).set({ name: 'Renamed' }).where(eq(decks.id, renamed.deckId)).run()
    expect(
      importUndoRepo.undoImport({ workspaceId: null }, renamed.deckId, 'delete-all', { db, now }),
    ).toMatchObject({
      ok: true,
      deckName: 'Renamed',
    })
    const old = seedImport(1, 0, 'Imported (json) on 2026-11-01')
    expect(
      importUndoRepo.undoImport({ workspaceId: null }, old.deckId, 'delete-all', { db, now }),
    ).toEqual({
      ok: false,
      reason: 'window-closed',
    })
    const mine = seedImport(1, 0, 'Mine')
    expect(
      importUndoRepo.undoImport({ workspaceId: null }, mine.deckId, 'delete-all', { db, now }),
    ).toEqual({
      ok: false,
      reason: 'not-an-import',
    })
    expect(
      importUndoRepo.undoImport({ workspaceId: null }, 98765, 'delete-all', { db, now }),
    ).toEqual({
      ok: false,
      reason: 'not-found',
    })
  })
})
