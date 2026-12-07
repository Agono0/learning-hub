/**
 * Note ↔ card links that outlive the deleted side (spec 22.9 REL-1001).
 *
 * The three columns that join a note to a card are not foreign keys, so SQLite never refuses the
 * delete that leaves one behind. These tests pin both halves of the answer: the delete paths clear
 * the other side themselves, and the check plus repair finds and clears what earlier data still
 * carries.
 */
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { eq } from 'drizzle-orm'
import { beforeAll, beforeEach, describe, expect, it } from 'vitest'
import {
  cards,
  clearNoteBulletCardLinksForDeck,
  createBasicCards,
  createNote,
  decks,
  deleteNote,
  findDanglingNoteCardLinks,
  findOrCreateDeck,
  initDb,
  noteBullets,
  noteLinks,
  notes,
  repairDanglingNoteCardLinks,
  setDb,
  withTransaction,
  type LearningHubDB,
} from '../src/index'

let db: LearningHubDB
let n = 0

beforeAll(async () => {
  db = await initDb({ path: join(mkdtempSync(join(tmpdir(), 'lh-ncl-')), 'n.db') })
  setDb(db)
})

beforeEach(() => {
  db.delete(noteLinks).run()
  db.delete(noteBullets).run()
  db.delete(notes).run()
  db.delete(cards).run()
  db.delete(decks).run()
})

/** A note with one bullet, and one card that came from that bullet, the way the card routes write it. */
function noteWithCard() {
  n += 1
  const { note } = createNote(
    { workspaceId: null },
    { title: `Note ${n}`, content: '- the point worth keeping' },
  )
  const bullet = db.select().from(noteBullets).where(eq(noteBullets.noteId, note.id)).all()[0]!
  const deck = findOrCreateDeck({ workspaceId: null }, `Deck ${n}`)
  const { cardIds } = createBasicCards(deck.id, 'Q: what is it\nA: a thing')
  const cardId = cardIds[0]!
  db.update(cards).set({ noteId: note.id, bulletId: bullet.id }).where(eq(cards.id, cardId)).run()
  db.update(noteBullets).set({ cardId }).where(eq(noteBullets.id, bullet.id)).run()
  return { noteId: note.id, bulletId: bullet.id, cardId, deckId: deck.id }
}

describe('the delete paths clear the other side', () => {
  it('a card made from a note keeps its content and stops naming the note once the note is deleted', () => {
    const { noteId, cardId } = noteWithCard()
    expect(deleteNote(noteId)).toBe(true)

    const card = db.select().from(cards).where(eq(cards.id, cardId)).all()[0]!
    expect(card).toBeDefined()
    expect(card.noteId).toBeNull()
    expect(card.bulletId).toBeNull()
    expect(findDanglingNoteCardLinks(db).cardsWithoutNote).toEqual([])
    expect(findDanglingNoteCardLinks(db).cardsWithoutBullet).toEqual([])
  })
})

describe('what earlier data still carries', () => {
  it('finds a bullet that names a card which is gone, and the repair clears the pointer but keeps the bullet', () => {
    const { bulletId, cardId } = noteWithCard()
    // The shape a delete left behind before the writer was fixed: the card row is gone, the bullet
    // still prints its number.
    db.delete(cards).where(eq(cards.id, cardId)).run()

    const found = findDanglingNoteCardLinks(db)
    expect(found.bulletsWithoutCard).toContain(bulletId)

    const result = repairDanglingNoteCardLinks(db)
    expect(result.clearedBullets).toBe(1)
    expect(result.after.bulletsWithoutCard).toEqual([])

    const bullet = db.select().from(noteBullets).where(eq(noteBullets.id, bulletId)).all()[0]!
    expect(bullet).toBeDefined()
    expect(bullet.cardId).toBeNull()
  })

  it('finds a card that names a note which is gone, and the repair keeps the card', () => {
    const { noteId, cardId } = noteWithCard()
    // Delete the note behind the repository's back, which is what an import rollback used to do.
    db.delete(noteBullets).where(eq(noteBullets.noteId, noteId)).run()
    db.delete(notes).where(eq(notes.id, noteId)).run()

    const found = findDanglingNoteCardLinks(db)
    expect(found.cardsWithoutNote).toContain(cardId)

    const result = repairDanglingNoteCardLinks(db)
    expect(result.clearedCards).toBe(1)
    expect(result.after.cardsWithoutNote).toEqual([])
    expect(db.select().from(cards).where(eq(cards.id, cardId)).all()).toHaveLength(1)
  })

  it('clearing a deck clears the bullets that named its cards', () => {
    const { bulletId, deckId } = noteWithCard()
    withTransaction((tx) => {
      expect(clearNoteBulletCardLinksForDeck(tx, deckId)).toBe(1)
      tx.delete(cards).where(eq(cards.deckId, deckId)).run()
      tx.delete(decks).where(eq(decks.id, deckId)).run()
    })
    const bullet = db.select().from(noteBullets).where(eq(noteBullets.id, bulletId)).all()[0]!
    expect(bullet.cardId).toBeNull()
    expect(findDanglingNoteCardLinks(db).bulletsWithoutCard).toEqual([])
  })

  it('a clean database reports no findings rather than a failure', () => {
    noteWithCard()
    const found = findDanglingNoteCardLinks(db)
    expect(found.cardsWithoutNote).toEqual([])
    expect(found.cardsWithoutBullet).toEqual([])
    expect(found.bulletsWithoutCard).toEqual([])
    expect(found.reachedLimit).toBe(false)
  })
})
