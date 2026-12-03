/**
 * GET /api/cards?sort=text — spec 10.40 LCL-001 and LCL-003 on the real route: the order is the
 * reader's collation, numbers sort by value, ties break on the card id so paging is stable, and
 * the newest-first list is untouched when no order is asked for.
 */
import { beforeAll, describe, expect, it } from 'vitest'
import { OwnerRequest as Request } from './helpers/principal'
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { eq } from 'drizzle-orm'

process.env.LEARNING_HUB_DB = join(mkdtempSync(join(tmpdir(), 'lh-cards-sort-')), 'c.db')

let GET: typeof import('../src/server/handlers/cards/route').GET
let deckId = 0
const ids = new Map<string, number>()

const front = (text: string) => ({ basic: { front: text, back: 'a' } })

type Body = {
  cards: { id: number }[]
  sort: { key: string; dir: string }
  total: number
  truncated: boolean
}

beforeAll(async () => {
  const D = await import('@learning-hub/db')
  ;({ GET } = await import('../src/server/handlers/cards/route'))
  const [deck] = D.db.insert(D.decks).values({ name: 'Sort' }).returning().all()
  deckId = deck!.id
  const texts = ['Zebra', 'بيت', 'Apple', 'أمل', 'فصل 10', 'فصل 2', 'فصل 1', 'same', 'same', 'same']
  D.db.transaction((tx) => {
    texts.forEach((text) => {
      const [row] = tx
        .insert(D.cards)
        .values({ deckId, type: 'basic', content: front(text), due: '2026-01-01T00:00:00.000Z' })
        .returning()
        .all()
      const key = `${text}#${ids.size}`
      ids.set(key, row!.id)
    })
  })
})

const get = async (query: string): Promise<Body> => {
  const res = await GET(new Request(`http://localhost/api/cards?deckId=${deckId}${query}`))
  expect(res.status).toBe(200)
  return (await res.json()) as Body
}

const fronts = async (query: string): Promise<string[]> => {
  const body = await get(query)
  const D = await import('@learning-hub/db')
  return body.cards.map((c) => {
    const row = D.db.select().from(D.cards).where(eq(D.cards.id, c.id)).get()
    return (row!.content as { basic: { front: string } }).basic.front
  })
}

describe('GET /api/cards text order', () => {
  it('sorts Arabic rows first for an Arabic reader, then Latin', async () => {
    expect(await fronts('&sort=text&dir=asc&locale=ar-EG')).toEqual([
      'أمل',
      'بيت',
      'فصل 1',
      'فصل 2',
      'فصل 10',
      'Apple',
      'same',
      'same',
      'same',
      'Zebra',
    ])
  })

  it('reverses the text order inside each script group, keeping Arabic first', async () => {
    const desc = await fronts('&sort=text&dir=desc&locale=ar-EG')
    expect(desc.slice(0, 5)).toEqual(['فصل 10', 'فصل 2', 'فصل 1', 'بيت', 'أمل'])
    expect(desc.slice(5)).toEqual(['Zebra', 'same', 'same', 'same', 'Apple'])
  })

  it('keeps the newest-first list when no order is asked for', async () => {
    const body = await get('')
    expect(body.sort.key).toBe('created')
    expect(body.cards).toHaveLength(10)
    expect(body.total).toBe(10)
    expect(body.truncated).toBe(false)
  })

  it('pages equal texts without repeating or dropping a row', async () => {
    const first = await get('&sort=text&dir=asc&locale=ar-EG&limit=4')
    const second = await get('&sort=text&dir=asc&locale=ar-EG&limit=4&offset=4')
    const third = await get('&sort=text&dir=asc&locale=ar-EG&limit=4&offset=8')
    const seen = [...first.cards, ...second.cards, ...third.cards].map((c) => c.id)
    expect(seen).toHaveLength(10)
    expect(new Set(seen).size).toBe(10)
    // The three 'same' rows land in id order, so a page boundary cannot split them badly.
    const sameIds = [...ids.entries()]
      .filter(([key]) => key.startsWith('same#'))
      .map(([, id]) => id)
      .sort((a, b) => a - b)
    expect(seen.slice(6, 9)).toEqual(sameIds)
  })

  it('reports the total alongside the page it returned', async () => {
    const body = await get('&sort=text&dir=asc&locale=ar-EG&limit=2')
    expect(body.cards).toHaveLength(2)
    expect(body.total).toBe(10)
    expect(body.sort).toEqual({ key: 'text', dir: 'asc' })
  })
})
