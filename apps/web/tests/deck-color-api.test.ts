/**
 * A deck's colour mark (spec 10.100 DCL-001, DCL-002): a palette colour is stored and read back, a
 * colour outside the palette is refused with 400, and null clears the mark back to none.
 */
import { beforeAll, describe, expect, it } from 'vitest'
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { decks, getDb } from '@learning-hub/db'
import { makeTestOwner, type TestOwner } from './helpers/principal'

process.env.LEARNING_HUB_DB = join(mkdtempSync(join(tmpdir(), 'lh-deck-color-')), 't.db')

const ORIGIN = 'http://localhost:3000'

let R: typeof import('@/server/handlers/decks/[id]/route')
let owner: TestOwner
let deckId: number

const ctxFor = (id: number) => ({ params: Promise.resolve({ id: String(id) }) })

const patch = (body: unknown, id = deckId) =>
  R.PATCH(owner.request(`/api/decks/${id}`, { method: 'PATCH', json: body }), ctxFor(id))

const storedColor = () =>
  getDb()
    .select()
    .from(decks)
    .all()
    .find((row) => row.id === deckId)?.color ?? null

beforeAll(async () => {
  owner = await makeTestOwner({ origin: ORIGIN })
  R = await import('@/server/handlers/decks/[id]/route')
  deckId = getDb().insert(decks).values({ name: 'Colour drill' }).returning().all()[0]!.id
})

describe('PATCH /api/decks/:id colour', () => {
  it('stores a palette colour (DCL-001.2)', async () => {
    const res = await patch({ color: 'teal' })
    expect(res.status).toBe(200)
    expect(storedColor()).toBe('teal')
  })

  it('refuses a colour outside the palette (DCL-002.1)', async () => {
    const res = await patch({ color: '#ff00aa' })
    expect(res.status).toBe(400)
    expect(storedColor()).toBe('teal')
  })

  it('clears the mark back to none (DCL-001.5)', async () => {
    const res = await patch({ color: null })
    expect(res.status).toBe(200)
    expect(storedColor()).toBeNull()
  })
})
