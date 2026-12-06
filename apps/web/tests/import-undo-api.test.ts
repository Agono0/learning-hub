/**
 * /api/import/undo (spec 17.70 IRS-002): the preview and the undo, end to end through the real
 * import handler, so the description the importer writes is exactly what undo reads back.
 */
import { beforeAll, describe, expect, it } from 'vitest'
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { exportDeckToJSON } from '@learning-hub/core/anki-export'
import { OwnerRequest as Request } from './helpers/principal'

process.env.LEARNING_HUB_DB = join(mkdtempSync(join(tmpdir(), 'lh-import-undo-')), 'undo.db')

let importRoute: typeof import('../src/server/handlers/import/route')
let undoRoute: typeof import('../src/server/handlers/import/undo/route')
let db: typeof import('@learning-hub/db')

beforeAll(async () => {
  db = await import('@learning-hub/db')
  importRoute = await import('../src/server/handlers/import/route')
  undoRoute = await import('../src/server/handlers/import/undo/route')
})

/** Import a two-card deck through the real route and return its deck id. */
async function importDeck(name: string): Promise<number> {
  const payload = JSON.stringify(
    exportDeckToJSON({
      name,
      cards: [
        { type: 'basic', content: { basic: { front: 'Q1', back: 'A1' } }, tags: [] },
        { type: 'basic', content: { basic: { front: 'Q2', back: 'A2' } }, tags: [] },
      ],
    }),
  )
  const res = await importRoute.POST(
    new Request('http://localhost/api/import', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ kind: 'json', payload }),
    }),
  )
  expect(res.status).toBe(201)
  return ((await res.json()) as { deckId: number }).deckId
}

const preview = (deckId: number | string) =>
  undoRoute.GET(new Request(`http://localhost/api/import/undo?deckId=${deckId}`))
const undo = (body: unknown) =>
  undoRoute.POST(
    new Request('http://localhost/api/import/undo', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify(body),
    }),
  )

describe('/api/import/undo', () => {
  it('previews a fresh import: name, 2 cards, none reviewed, a plain delete', async () => {
    const id = await importDeck('Undo preview deck')
    const res = await preview(id)
    expect(res.status).toBe(200)
    const body = await res.json()
    expect(body).toMatchObject({ deckName: 'Undo preview deck', cardCount: 2, reviewedCount: 0 })
    expect(body.plan).toMatchObject({ allowed: true, choice: 'delete' })
  })

  it('undoes the import: the deck and its cards are gone', async () => {
    const id = await importDeck('Undo run deck')
    const res = await undo({ deckId: id, mode: 'delete-all' })
    expect(res.status).toBe(200)
    expect(await res.json()).toMatchObject({ ok: true, removed: 2, kept: 0 })
    expect((await preview(id)).status).toBe(404)
  })

  it('answers 409 for a deck whose description was changed, and leaves it alone', async () => {
    const id = await importDeck('Undo edited deck')
    const { eq } = await import('drizzle-orm')
    await db.db.update(db.decks).set({ description: 'Now my own deck' }).where(eq(db.decks.id, id))
    const res = await undo({ deckId: id, mode: 'delete-all' })
    expect(res.status).toBe(409)
    expect(await res.json()).toMatchObject({ reason: 'not-an-import' })
    expect((await preview(id)).status).toBe(200)
  })

  it('rejects a bad deckId, a bad mode and an unknown deck', async () => {
    expect((await preview('abc')).status).toBe(400)
    expect((await undo({ deckId: 1, mode: 'burn' })).status).toBe(400)
    expect((await undo({ deckId: 987654, mode: 'delete-all' })).status).toBe(404)
  })
})
