import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { eq } from 'drizzle-orm'
import { afterAll, beforeAll, describe, expect, it } from 'vitest'
import { createCardFromNote } from '../src/repos/literature-note'
import {
  addBasicCard,
  batchCreateOcclusionCards,
  cards,
  createNote,
  decks,
  initDb,
  setDb,
  type LearningHubDB,
} from '../src/index'

/**
 * A card's workspace is its deck's. These three writers take a deck id rather than a scope, so the
 * tenancy boundary for them is the deck read inside the writer. If that read ever goes unscoped, the
 * card silently inherits whatever the deck row says, and these tests are what would notice.
 */
const WS = 'ws-deck-derived'

let db: LearningHubDB
let deckId: number
let otherDeckId: number

beforeAll(async () => {
  const tmp = mkdtempSync(join(tmpdir(), 'lh-deck-derived-'))
  db = await initDb({ path: join(tmp, 'deck-derived.db') })
  setDb(db)
  deckId = db.insert(decks).values({ name: 'Scoped', workspaceId: WS }).returning().all()[0]!.id
  otherDeckId = db
    .insert(decks)
    .values({ name: 'Other', workspaceId: 'ws-other' })
    .returning()
    .all()[0]!.id
})

afterAll(() => {
  try {
    ;(db as unknown as { close?: () => void }).close?.()
  } catch {
    /* ignore */
  }
})

describe('card writers take the workspace from their deck', () => {
  it('addBasicCard writes the deck workspace, not another one', () => {
    const id = addBasicCard(deckId, 'front', 'back', { db })
    const row = db.select().from(cards).where(eq(cards.id, id!)).all()[0]!
    expect(row.workspaceId).toBe(WS)

    const other = addBasicCard(otherDeckId, 'f', 'b', { db })
    expect(db.select().from(cards).where(eq(cards.id, other!)).all()[0]!.workspaceId).toBe(
      'ws-other',
    )
  })

  it('createCardFromNote writes the deck workspace', () => {
    const note = createNote(
      { workspaceId: WS },
      { title: 'Photosynthesis', content: '- Chlorophyll absorbs light' },
      { db },
    )
    const result = createCardFromNote(note.note.id, deckId, { db })
    expect(result?.cardId).not.toBeNull()
    const row = db.select().from(cards).where(eq(cards.id, result!.cardId!)).all()[0]!
    expect(row.workspaceId).toBe(WS)
  })

  it('batchCreateOcclusionCards writes the deck workspace on every card', () => {
    const created = batchCreateOcclusionCards(
      deckId,
      {
        imageId: 1,
        rects: [
          { id: 'r1', x: 0, y: 0, w: 10, h: 10, label: 'one' },
          { id: 'r2', x: 20, y: 0, w: 10, h: 10, label: 'two' },
        ],
      },
      db,
    )
    expect(created.length).toBeGreaterThan(0)
    for (const card of created) expect(card.workspaceId).toBe(WS)
  })
})
