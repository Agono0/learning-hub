/**
 * The leaderboard sync parses a friend's envelope with `friendStatsSchema` instead of casting it.
 *
 * The document comes from another install over the network. The route used to check one field
 * (`schema === 'lh-stats/v1'`) and then `as FriendStats`, so a string streak, a negative total, a
 * float level and any extra key the document carried all reached the stored row and the screen that
 * renders it. These cases pin the parse: a malformed envelope is a failed friend with the generic
 * reason, and a well-formed one is stored with the schema's fields and nothing else.
 */
import { beforeAll, describe, expect, it, vi } from 'vitest'
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { makeTestOwner, type TestOwner } from './helpers/principal'

process.env.LEARNING_HUB_DB = join(mkdtempSync(join(tmpdir(), 'lh-stats-shape-')), 'm.db')

const FRIEND = {
  id: 7,
  alias: 'froberto',
  gistUrl: 'https://gist.githubusercontent.com/froberto/20d072aeeb233707f558216bd3a958bb/raw',
}

const VALID = {
  v: 1,
  schema: 'lh-stats/v1',
  username: 'froberto',
  streak: 12,
  weeklyXp: 340,
  totalReviews: 1900,
  level: 4,
  updatedAt: '2026-12-05T00:00:00.000Z',
}

// The route imports `listFriends` and `updateFriendSync` from `@learning-hub/db/repos/social` (#4814),
// so an index mock intercepted neither and `stored` below was a spy on a function nothing called. The
// leaf keeps its real exports, with the two the route takes replaced by spies.
vi.mock('@learning-hub/db/repos/social', async (orig) => {
  const actual = (await orig()) as typeof import('@learning-hub/db/repos/social')
  return { ...actual, listFriends: vi.fn(), updateFriendSync: vi.fn() }
})

vi.mock('@/server/bounded-fetch', async (orig) => {
  const actual = (await orig()) as typeof import('@/server/bounded-fetch')
  return { ...actual, boundedFetchText: vi.fn() }
})

let owner: TestOwner

beforeAll(async () => {
  owner = await makeTestOwner()
})

async function sync(body: string) {
  const db = await import('@learning-hub/db/repos/social')
  const fetch = await import('@/server/bounded-fetch')
  vi.mocked(db.listFriends).mockReturnValue([FRIEND] as never)
  vi.mocked(db.updateFriendSync).mockClear()
  vi.mocked(fetch.boundedFetchText).mockResolvedValue({
    ok: true,
    status: 200,
    text: body,
  } as never)
  const route = await import('../src/server/handlers/social/leaderboard/sync/route')
  const res = await route.POST(owner.request('/api/social/leaderboard/sync', { method: 'POST' }))
  return {
    status: res.status,
    json: (await res.json()) as {
      ok: boolean
      synced: number
      failed: Array<{ alias: string; reason: string }>
    },
    stored: vi.mocked(db.updateFriendSync),
  }
}

describe('leaderboard sync: the envelope is parsed, not cast', () => {
  it('stores a well-formed envelope and nothing the schema does not name', async () => {
    const { json, stored } = await sync(JSON.stringify({ ...VALID, evil: 'ignored' }))
    expect(json.synced).toBe(1)
    expect(json.failed).toEqual([])
    expect(stored).toHaveBeenCalledTimes(1)
    const [, payload] = stored.mock.calls[0] as [number, string]
    const parsed = JSON.parse(payload) as Record<string, unknown>
    expect(parsed).toEqual({ ...VALID, username: 'froberto' })
    expect(parsed).not.toHaveProperty('evil')
  })

  it('refuses a document whose fields are the wrong type, and stores nothing', async () => {
    const { json, stored } = await sync(JSON.stringify({ ...VALID, streak: '12' }))
    expect(json.synced).toBe(0)
    expect(json.failed).toEqual([{ alias: 'froberto', reason: 'not an lh-stats/v1 envelope' }])
    expect(stored).not.toHaveBeenCalled()
  })

  it('refuses a negative total, a float level and a missing field', async () => {
    for (const broken of [
      { ...VALID, totalReviews: -1 },
      { ...VALID, level: 2.5 },
      { ...VALID, updatedAt: undefined },
    ]) {
      const { json, stored } = await sync(JSON.stringify(broken))
      expect(json.synced, JSON.stringify(broken)).toBe(0)
      expect(stored).not.toHaveBeenCalled()
    }
  })

  it('refuses a body that is not JSON at all', async () => {
    const { json } = await sync('<h1>not a gist of stats</h1>')
    expect(json.synced).toBe(0)
    expect(json.failed).toEqual([{ alias: 'froberto', reason: 'gist is not JSON' }])
  })
})
