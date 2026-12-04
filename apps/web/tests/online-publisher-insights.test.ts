/**
 * /api/online/insights: a publisher sees their own items' installs per day, small buckets are
 * hidden rather than shown, and nothing newer than yesterday appears.
 */
import { beforeAll, describe, expect, it, vi } from 'vitest'
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'

process.env.LEARNING_HUB_DB = join(mkdtempSync(join(tmpdir(), 'lh-insights-')), 'i.db')

vi.mock('@/lib/auth', async (orig) => (await import('./helpers/owner-auth')).ownerAuth(orig))

let R: { GET: (r: Request) => Promise<Response> }
let alias = ''
const DAY = 24 * 60 * 60 * 1000

interface Answer {
  ok: boolean
  publisherKey: string
  visibleUntil: string
  items: {
    id: string
    series: { empty: boolean; buckets: { day: string; installs: number | null; masked: boolean }[] }
  }[]
}

const dayKey = (t: number) => new Date(t).toISOString().slice(0, 10)

beforeAll(async () => {
  const { getOnlineIdentity } = await import('@learning-hub/db')
  alias = getOnlineIdentity().alias
  R = await import('../src/server/handlers/online/insights/route')
})

async function seed(
  id: string,
  author: string,
  copies: number[],
  state: 'listed' | 'unshared' = 'listed',
) {
  const { getDb } = await import('@learning-hub/db')
  const { communityItems, communityCopies, decks } = await import('@learning-hub/db/schema')
  const db = getDb()
  db.insert(communityItems)
    .values({
      id,
      kind: 'deck',
      author,
      language: 'en',
      licenceLine: 'CC0',
      snapshot: '[]',
      state,
      createdAt: 1,
      updatedAt: 1,
    })
    .run()
  const deck = db
    .insert(decks)
    .values({ name: `deck ${id}` })
    .returning()
    .get()
  copies.forEach((at, index) => {
    db.insert(communityCopies)
      .values({
        id: `${id}_c${index}`,
        itemId: id,
        deckId: String(deck.id),
        copier: 'someone',
        creditVisible: 1,
        createdAt: at,
      })
      .run()
  })
}

describe('publisher insights', () => {
  it('says the window is empty when the publisher has nothing', async () => {
    const json = (await (
      await R.GET(new Request('http://localhost/api/online/insights'))
    ).json()) as Answer
    expect(json.ok).toBe(true)
    expect(json.items).toEqual([])
    expect(json.visibleUntil).toBe(dayKey(Date.now() - DAY))
  })

  it('hides a bucket smaller than five instead of showing the number', async () => {
    const yesterday = Date.now() - 2 * DAY
    await seed('ci_mine', alias, [yesterday, yesterday + 1000])
    const json = (await (
      await R.GET(new Request('http://localhost/api/online/insights'))
    ).json()) as Answer
    const series = json.items.find((item) => item.id === 'ci_mine')
    expect(series).toBeDefined()
    const bucket = series?.series.buckets.find((b) => b.day === dayKey(yesterday))
    expect(bucket?.installs).toBeNull()
    expect(bucket?.masked).toBe(true)
  })

  it("does not show another author's item", async () => {
    await seed('ci_theirs', 'Someone Else', [Date.now() - 2 * DAY])
    const json = (await (
      await R.GET(new Request('http://localhost/api/online/insights'))
    ).json()) as Answer
    expect(json.items.some((item) => item.id === 'ci_theirs')).toBe(false)
  })
})
