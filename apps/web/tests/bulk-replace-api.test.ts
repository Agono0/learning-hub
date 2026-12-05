/**
 * Find and replace across cards (spec 10.99 FNR-001, FNR-002): the preview names the count, the run is
 * one transaction, the undo restores every card, a cloze marker is refused and listed, and a media
 * field is refused outright.
 */
import { beforeAll, describe, expect, it } from 'vitest'
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { cards, decks, getDb } from '@learning-hub/db'
import { makeTestOwner, type TestOwner } from './helpers/principal'

process.env.LEARNING_HUB_DB = join(mkdtempSync(join(tmpdir(), 'lh-bulk-replace-')), 't.db')

const ORIGIN = 'http://localhost:3000'

let H: typeof import('@/server/handlers/cards/bulk-replace/route')
let U: typeof import('@/server/handlers/cards/bulk-replace/undo/route')
let owner: TestOwner
let deckId: number
let clozeCardId: number

const call = (body: unknown) =>
  H.POST(owner.request('/api/cards/bulk-replace', { method: 'POST', json: body }))
const undo = (undoId: number) =>
  U.POST(owner.request('/api/cards/bulk-replace/undo', { method: 'POST', json: { undoId } }))

const fronts = () =>
  getDb()
    .select()
    .from(cards)
    .all()
    .map((card) => (card.content as { basic?: { front?: string } }).basic?.front ?? '')

beforeAll(async () => {
  owner = await makeTestOwner({ origin: ORIGIN })
  H = await import('@/server/handlers/cards/bulk-replace/route')
  U = await import('@/server/handlers/cards/bulk-replace/undo/route')
  const db = getDb()
  deckId = db.insert(decks).values({ name: 'Policy drill' }).returning().all()[0]!.id
  for (let i = 0; i < 100; i += 1) {
    db.insert(cards)
      .values({
        deckId,
        type: 'basic',
        due: '2020-01-01T00:00:00.000Z',
        content: { basic: { front: `the us policy ${i}`, back: 'answer' } } as never,
      })
      .run()
  }
  clozeCardId = db
    .insert(cards)
    .values({
      deckId,
      type: 'cloze',
      due: '2020-01-01T00:00:00.000Z',
      content: { cloze: { text: 'The {{c1::capital}} of France' } } as never,
    })
    .returning()
    .all()[0]!.id
})

describe('preview then run', () => {
  it('names the count and a sample without changing anything', async () => {
    const before = fronts()
    const res = await call({ deckId, field: 'basic.front', find: 'us', replace: 'our' })
    expect(res.status).toBe(200)
    const body = (await res.json()) as { count: number; ran: boolean; sample: unknown[] }
    expect(body.ran).toBe(false)
    expect(body.count).toBe(100)
    expect(body.sample.length).toBe(5)
    expect(fronts()).toEqual(before)
  })

  it('runs in one transaction and undoes every card', async () => {
    const res = await call({
      deckId,
      field: 'basic.front',
      find: 'us',
      replace: 'our',
      confirm: true,
    })
    const body = (await res.json()) as { undoId: number; count: number; logLine: string }
    expect(body.count).toBe(100)
    expect(body.undoId).toBeGreaterThan(0)
    expect(body.logLine).toContain('100 cards')
    expect(body.logLine).not.toContain('us')

    const changed = fronts()
    expect(changed.filter((front) => front.includes('our')).length).toBe(100)
    expect(changed.some((front) => front.includes('the us policy'))).toBe(false)

    const undone = await undo(body.undoId)
    expect(undone.status).toBe(200)
    expect(((await undone.json()) as { restored: number }).restored).toBe(100)
    expect(fronts().filter((front) => front.includes('the us policy')).length).toBe(100)
    expect((await undo(body.undoId)).status).toBe(404)
  })
})

describe('what it refuses', () => {
  it('refuses a cloze marker match and lists the card', async () => {
    const res = await call({ deckId, field: 'cloze.text', find: 'capital', replace: 'capitol' })
    const body = (await res.json()) as {
      count: number
      refused: { cardId: number; reason: string }[]
    }
    expect(body.count).toBe(0)
    expect(body.refused).toEqual([{ cardId: clozeCardId, reason: 'cloze_structure' }])
  })

  it('refuses a media field outright', async () => {
    const res = await call({ deckId, field: 'basic.imageId', find: '1', replace: '2' })
    expect(res.status).toBe(422)
  })

  it('refuses an empty find string', async () => {
    const res = await call({ deckId, field: 'basic.front', find: '', replace: 'x' })
    // Rejected at the schema (400) or by the core rule (422): either way it never runs.
    expect([400, 422]).toContain(res.status)
  })

  it('refuses a request without the owner session', async () => {
    const res = await H.POST(
      new Request(`${ORIGIN}/api/cards/bulk-replace`, {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ deckId, field: 'basic.front', find: 'x', replace: 'y' }),
      }),
    )
    expect(res.ok).toBe(false)
  })
})
