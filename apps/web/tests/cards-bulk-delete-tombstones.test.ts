/**
 * DELETE /api/cards?ids= (CDK-104) does the two things the single-card delete (CDK-105) does:
 *
 *  - every removed row leaves a deletion tombstone with the same natural key, so sync cannot
 *    resurrect a bulk-deleted card as a remote row
 *  - every note bullet that names one of those cards stops naming it, so a bullet does not keep
 *    printing a card that no longer exists
 *
 * Both assertions fail on the code before this change: the bulk path deleted rows and nothing else.
 */
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { beforeAll, beforeEach, describe, expect, it } from 'vitest'
import { makeTestOwner, type TestOwner } from './helpers/principal'

process.env.LEARNING_HUB_DB = join(mkdtempSync(join(tmpdir(), 'lh-bulk-delete-')), 'test.db')

let owner: TestOwner
let db: typeof import('@learning-hub/db')
let cardsRoute: typeof import('../src/server/handlers/cards/route')
let cardRoute: typeof import('../src/server/handlers/cards/[id]/route')

beforeAll(async () => {
  owner = await makeTestOwner()
  db = await import('@learning-hub/db')
  cardsRoute = await import('../src/server/handlers/cards/route')
  cardRoute = await import('../src/server/handlers/cards/[id]/route')
})

beforeEach(() => {
  db.db.delete(db.syncTombstones).run()
})

let deckSeq = 0

/** A card in its own deck, with the natural key the tombstone has to carry. */
function makeCard(front: string): { id: number; key: string } {
  const deck = db.findOrCreateDeck({ workspaceId: null }, `Delete deck ${++deckSeq}`)
  const [row] = db.db
    .insert(db.cards)
    .values({
      deckId: deck.id,
      type: 'basic',
      content: { basic: { front, back: `${front} back` } },
      tags: [],
      due: new Date('2026-12-10T00:00:00.000Z').toISOString(),
    })
    .returning()
    .all()
  const key = db.computeRecordNaturalKey('cards', {
    deck_id: row!.deckId,
    source_key: row!.sourceKey,
    type: row!.type,
    content: JSON.stringify(row!.content),
  })
  return { id: row!.id, key: key! }
}

const bulkDelete = (ids: number[]) =>
  cardsRoute.DELETE(owner.request(`/api/cards?ids=${ids.join(',')}`, { method: 'DELETE' }))

const singleDelete = (id: number) =>
  cardRoute.DELETE(owner.request(`/api/cards/${id}`, { method: 'DELETE' }), {
    params: Promise.resolve({ id: String(id) }),
  })

function tombstoneKeys(): string[] {
  return db.listTombstones({ tableName: 'cards' }).map((row) => row.recordKey)
}

describe('a bulk delete leaves the tombstones a single delete leaves', () => {
  it('writes one tombstone per removed card, with the same natural key', async () => {
    const single = makeCard('deleted alone')
    const bulk = makeCard('deleted in a batch')

    expect((await singleDelete(single.id)).status).toBe(200)
    expect((await bulkDelete([bulk.id])).status).toBe(200)

    const keys = tombstoneKeys()
    // The single delete is the reference: whatever key it wrote, the bulk delete must write too.
    expect(keys).toContain(single.key)
    expect(keys).toContain(bulk.key)
    expect(db.db.select().from(db.cards).all()).toHaveLength(0)
  })

  it('leaves no tombstone for an id that matched no row', async () => {
    const res = await bulkDelete([987654])
    expect(res.status).toBe(200)
    expect(tombstoneKeys()).toHaveLength(0)
  })
})

describe('a bulk delete clears the note bullets that named those cards', () => {
  it('a bullet stops naming a card the batch removed', async () => {
    const gone = makeCard('named by a bullet')
    const [note] = db.db.insert(db.notes).values({ title: 'Ideas' }).returning().all()
    const [bullet] = db.db
      .insert(db.noteBullets)
      .values({ noteId: note!.id, content: 'made this into a card', position: 0, cardId: gone.id })
      .returning()
      .all()
    // The bullet really is naming the card, so the assertion below is about the delete and not
    // about a bullet that was never linked.
    expect(bullet!.cardId).toBe(gone.id)

    expect((await bulkDelete([gone.id])).status).toBe(200)

    const after = db.db.select().from(db.noteBullets).all()
    expect(after).toHaveLength(1)
    expect(after[0]!.cardId).toBeNull()
    expect(db.db.select().from(db.cards).all()).toHaveLength(0)
  })
})
