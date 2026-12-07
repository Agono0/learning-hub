/**
 * DELETE /api/cards?ids= — the bulk delete behind the browser view's multi-select (spec 10.17
 * CDK-104).
 *
 * The count in the answer is the count the delete produced. A selection held on screen can name
 * cards that are already gone, and the handler used to answer `deleted: ids.length`, so the caller
 * was told it had removed rows it never touched. Revert the handler to the requested count and the
 * first test below fails; that is the point of it.
 */
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { beforeAll, describe, expect, it } from 'vitest'
import { makeTestOwner, type TestOwner } from './helpers/principal'

process.env.LEARNING_HUB_DB = join(mkdtempSync(join(tmpdir(), 'lh-cards-delete-')), 'test.db')

let owner: TestOwner
let db: typeof import('@learning-hub/db')
let route: typeof import('../src/server/handlers/cards/route')

beforeAll(async () => {
  owner = await makeTestOwner()
  db = await import('@learning-hub/db')
  route = await import('../src/server/handlers/cards/route')
})

let deckSeq = 0
/** Cards in a fresh deck, by id, so a test can name real rows and ids that never existed. */
function deckWithCards(count: number): number[] {
  const deck = db.findOrCreateDeck({ workspaceId: null }, `Delete deck ${++deckSeq}`)
  const ids: number[] = []
  db.db.transaction((tx) => {
    for (let i = 0; i < count; i++) {
      const [row] = tx
        .insert(db.cards)
        .values({
          deckId: deck.id,
          type: 'basic',
          content: { basic: { front: `front ${i}`, back: `back ${i}` } },
          tags: [],
          due: new Date('2026-12-10T00:00:00.000Z').toISOString(),
        })
        .returning({ id: db.cards.id })
        .all()
      ids.push(row!.id)
    }
  })
  return ids
}

type DeleteBody = {
  ok: boolean
  deleted: number
  requested: number
  deletedIds: number[]
  missing: number[]
}

const remove = (ids: (number | string)[]) =>
  route.DELETE(owner.request(`/api/cards?ids=${ids.join(',')}`, { method: 'DELETE' }))

const storedIds = () =>
  db.db
    .select({ id: db.cards.id })
    .from(db.cards)
    .all()
    .map((row) => row.id)

describe('DELETE /api/cards?ids=', () => {
  it('reports the rows it removed, not the ids it was asked for', async () => {
    const [first, second] = deckWithCards(2)
    const absent = 987654321
    const res = await remove([first!, second!, absent])
    expect(res.status).toBe(200)
    const body = (await res.json()) as DeleteBody
    expect(body.deleted).toBe(2)
    expect(body.requested).toBe(3)
    expect(body.deletedIds.sort((a, b) => a - b)).toEqual([first!, second!].sort((a, b) => a - b))
    expect(body.missing).toEqual([absent])
    // The number keeps its old type, so a reader that only takes `deleted` still works.
    expect(typeof body.deleted).toBe('number')
    const stored = storedIds()
    expect(stored).not.toContain(first)
    expect(stored).not.toContain(second)
  })

  it('answers an all-gone selection with deleted: 0, not its length', async () => {
    const res = await remove([987654322, 987654323])
    expect(res.status).toBe(200)
    const body = (await res.json()) as DeleteBody
    expect(body.deleted).toBe(0)
    expect(body.requested).toBe(2)
    expect(body.missing).toEqual([987654322, 987654323])
  })

  it('counts an id named twice once, because only one row can go', async () => {
    const [only] = deckWithCards(1)
    const res = await remove([only!, only!])
    expect(res.status).toBe(200)
    const body = (await res.json()) as DeleteBody
    expect(body.deleted).toBe(1)
    expect(body.requested).toBe(1)
    expect(storedIds()).not.toContain(only)
  })

  it('refuses a list over the ceiling instead of deleting a prefix of it', async () => {
    const before = storedIds().length
    const over = Array.from({ length: route.MAX_CARD_ID_LIST + 1 }, (_, i) => i + 1)
    const res = await remove(over)
    expect(res.status).toBe(400)
    const body = (await res.json()) as { error: string; code?: string }
    expect(body.code).toBe('too_many_ids')
    expect(body.error).toContain(String(route.MAX_CARD_ID_LIST))
    // A refusal, not a truncated delete: the table is exactly as it was.
    expect(storedIds().length).toBe(before)
  })

  it('still answers 400 for an empty list', async () => {
    const res = await remove([])
    expect(res.status).toBe(400)
    expect(((await res.json()) as { error: string }).error).toBe('ids required')
  })
})
