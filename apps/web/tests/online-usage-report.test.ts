/**
 * /api/online/usage: aggregated per item, masked under five, the CSV masking with the table, and the
 * daily refresh ceiling.
 */
import { beforeAll, describe, expect, it, vi } from 'vitest'
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'

process.env.LEARNING_HUB_DB = join(mkdtempSync(join(tmpdir(), 'lh-usage-')), 'u.db')

vi.mock('@/lib/auth', async (orig) => (await import('./helpers/owner-auth')).ownerAuth(orig))

let R: { GET: (r: Request) => Promise<Response>; POST: (r: Request) => Promise<Response> }

interface Answer {
  ok: boolean
  aggregation: string
  rows: {
    itemId: string
    installs: number | null
    activeUsers: number | null
    masked: boolean
    label: string | null
  }[]
  updatedAt: number
  nextRefreshAt: number
}

async function seed(id: string, copiers: string[]) {
  const { getDb } = await import('@learning-hub/db')
  const { communityItems, communityCopies, decks } = await import('@learning-hub/db/schema')
  const db = getDb()
  db.insert(communityItems)
    .values({
      id,
      kind: 'deck',
      author: 'Sam',
      language: 'en',
      licenceLine: 'CC0',
      snapshot: '[]',
      state: 'listed',
      createdAt: 1,
      updatedAt: 1,
    })
    .run()
  const deck = db
    .insert(decks)
    .values({ name: `deck ${id}` })
    .returning()
    .get()
  copiers.forEach((copier, index) => {
    db.insert(communityCopies)
      .values({
        id: `${id}_${index}`,
        itemId: id,
        deckId: String(deck.id),
        copier,
        creditVisible: 1,
        createdAt: 1,
      })
      .run()
  })
}

beforeAll(async () => {
  R = await import('../src/server/handlers/online/usage/route')
  await seed('ci_small', ['a', 'b'])
  await seed('ci_big', ['c', 'd', 'e', 'f', 'g'])
})

describe('usage report', () => {
  it('masks an item with fewer than five installs and shows one above it', async () => {
    await R.POST(new Request('http://localhost/api/online/usage', { method: 'POST' }))
    const json = (await (
      await R.GET(new Request('http://localhost/api/online/usage'))
    ).json()) as Answer
    expect(json.aggregation).toBe('per_item')

    const small = json.rows.find((row) => row.itemId === 'ci_small')
    expect(small?.masked).toBe(true)
    expect(small?.installs).toBeNull()
    expect(small?.label).toBe('fewer_than_five')

    const big = json.rows.find((row) => row.itemId === 'ci_big')
    expect(big?.masked).toBe(false)
    expect(big?.installs).toBe(5)
    expect(big?.activeUsers).toBe(5)
  })

  it('carries no member, handle or device identifier', async () => {
    const json = (await (
      await R.GET(new Request('http://localhost/api/online/usage'))
    ).json()) as Answer
    expect(Object.keys(json.rows[0]).sort()).toEqual([
      'activeUsers',
      'installs',
      'itemId',
      'label',
      'masked',
    ])
  })

  it('exports the same masking as the table', async () => {
    const res = await R.GET(new Request('http://localhost/api/online/usage?format=csv'))
    const csv = await res.text()
    expect(res.headers.get('content-type')).toContain('text/csv')
    expect(csv.split('\n')[0]).toBe('itemId,installs,activeUsers,masked')
    expect(csv).toContain('ci_small,fewer_than_five,fewer_than_five,true')
    expect(csv).toContain('ci_big,5,5,false')
  })

  it('says when the numbers were built and when they refresh', async () => {
    const json = (await (
      await R.GET(new Request('http://localhost/api/online/usage'))
    ).json()) as Answer
    expect(json.nextRefreshAt - json.updatedAt).toBe(24 * 60 * 60 * 1000)
  })
})
