/** /api/curriculum/skills/weakness-history against an isolated temp database (spec 46.06 MTC-605). */
import { mkdtempSync, readFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { beforeAll, describe, expect, it } from 'vitest'
import { ownerHeaders } from './helpers/principal'

process.env.LEARNING_HUB_DB = join(mkdtempSync(join(tmpdir(), 'lh-wkh-')), 'api.db')

let H: {
  get: typeof import('@/server/handlers/curriculum/skills/weakness-history/route').GET
  post: typeof import('@/server/handlers/curriculum/skills/weakness-history/route').POST
}

beforeAll(async () => {
  const route = await import('@/server/handlers/curriculum/skills/weakness-history/route')
  H = { get: route.GET, post: route.POST }
  const db = await import('@learning-hub/db')
  await db.initDb({ path: process.env.LEARNING_HUB_DB })
})

const URL_BASE = 'http://localhost/api/curriculum/skills/weakness-history'
const post = (body: unknown = {}, headers: Record<string, string> = ownerHeaders()) =>
  H.post(
    new Request(URL_BASE, {
      method: 'POST',
      headers: { 'content-type': 'application/json', ...headers },
      body: JSON.stringify(body),
    }),
  )
const get = (query = '', headers: Record<string, string> = ownerHeaders()) =>
  H.get(new Request(`${URL_BASE}${query}`, { headers }))
// eslint-disable-next-line @typescript-eslint/no-explicit-any
const json = async (res: Response) => (await res.json()) as Record<string, any>

describe('owner-session access (principal first)', () => {
  it('answers 401 to a GET and a POST with no credential, before reading the body', async () => {
    expect((await get('', {})).status).toBe(401)
    const res = await H.post(new Request(URL_BASE, { method: 'POST', body: 'not even json' }))
    expect(res.status).toBe(401)
  })

  it('calls requirePrincipal first in each exported handler', () => {
    const src = readFileSync(
      join(__dirname, '../src/server/handlers/curriculum/skills/weakness-history/route.ts'),
      'utf8',
    )
    for (const name of ['GET', 'POST']) {
      const body = src.slice(src.indexOf(`export const ${name} =`))
      // The call may name the capability it needs (`requirePrincipal(req, { capability })`), which
      // is still identity first: what this pins is that no handler reads a parameter before it.
      expect(body.slice(body.indexOf('{') + 1).trimStart()).toMatch(
        /^const principal = requirePrincipal\(req(?:, \{ capability: '[a-z.]+' \})?\)/,
      )
    }
  })
})

describe('record and read back', () => {
  it('starts with no snapshot and an unknown trend', async () => {
    const body = await json(await get())
    expect(body.snapshots).toEqual([])
    expect(body.trend.points).toBe(0)
    expect(body.trend.leechCount.direction).toBe('unknown')
  })

  it('records today and keeps one row when recorded twice the same day', async () => {
    const first = await post()
    expect(first.status).toBe(201)
    const snap = (await json(first)).snapshot
    expect(snap.leechThreshold).toBe(8)
    expect(snap.leechCount).toBeGreaterThanOrEqual(0)
    expect((await post()).status).toBe(201)
    const list = await json(await get())
    expect(list.snapshots).toHaveLength(1)
    expect(list.snapshots[0].day).toBe(snap.day)
    expect(list.trend.lastChecked).toBe(snap.day)
    expect(list.trend.leechCount.direction).toBe('unknown')
  })
})

describe('input', () => {
  it('refuses a body field, so an owner cannot be named', async () => {
    expect((await post({ ownerId: 'someone-else' })).status).toBe(400)
  })

  it('refuses an out-of-range limit', async () => {
    expect((await get('?limit=0')).status).toBe(400)
    expect((await get('?limit=1000')).status).toBe(400)
  })
})

describe('the install own cards, in both of their spellings', () => {
  it('counts a card written with the local sentinel as well as one carrying null', async () => {
    const before = (await json(await post())).snapshot.totalCards as number
    const store = await import('@learning-hub/db')
    const { db, decks, cards } = store
    const deck = db.insert(decks).values({ name: 'Install deck' }).returning().all()[0].id
    const row = (workspaceId: string | null, front: string) => ({
      workspaceId,
      deckId: deck,
      type: 'basic' as const,
      due: '2020-01-01T00:00:00.000Z',
      content: { basic: { front, back: 'x' } },
    })
    db.insert(cards)
      .values([row(null, 'install card'), row('local', 'local-spelled card')])
      .run()
    const after = (await json(await post())).snapshot.totalCards as number
    expect(after - before).toBe(2)
  })
})
