/**
 * /api/planner/day-store (spec 08.05, AMB-501/504/506), against an isolated temp database: three keys
 * and no more, a document comes back exactly as it went in, and an oversized write is refused.
 */
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { beforeAll, describe, expect, it } from 'vitest'

process.env.LEARNING_HUB_DB = join(mkdtempSync(join(tmpdir(), 'lh-amb525-')), 'api.db')

let route: typeof import('@/server/handlers/planner/day-store/route')
let pair: typeof import('@/server/handlers/auth/pair/route')
let dbm: typeof import('@learning-hub/db')

beforeAll(async () => {
  dbm = await import('@learning-hub/db')
  route = await import('@/server/handlers/planner/day-store/route')
  pair = await import('@/server/handlers/auth/pair/route')
  await dbm.initDb({ path: process.env.LEARNING_HUB_DB })
})

const HEADERS = { host: 'localhost:3000', 'sec-fetch-site': 'same-origin' }

const get = (headers: Record<string, string> = {}) =>
  new Request('http://localhost:3000/api/planner/day-store', {
    headers: { ...HEADERS, ...headers },
  })

const put = (body: unknown, headers: Record<string, string> = {}) =>
  new Request('http://localhost:3000/api/planner/day-store', {
    method: 'PUT',
    headers: { ...HEADERS, 'content-type': 'application/json', ...headers },
    body: JSON.stringify(body),
  })

describe('identity', () => {
  it('refuses a read and a write with no session', async () => {
    expect((await route.GET(get())).status).toBe(401)
    expect((await route.PUT(put({ key: 'guard', value: {} }))).status).toBe(401)
  })
})

describe('with an owner session', () => {
  let cookie = ''

  it('pairs an owner', async () => {
    const issued = dbm.issuePairing({ owner: { mode: 'fresh' }, issuedVia: 'cli' })
    const res = await pair.POST(
      new Request('http://localhost:3000/api/auth/pair', {
        method: 'POST',
        headers: { ...HEADERS, 'content-type': 'application/json' },
        body: JSON.stringify({ secret: issued.secret, deviceLabel: 'Test browser' }),
      }),
    )
    expect(res.status).toBe(201)
    cookie = (res.headers.get('set-cookie') ?? '').split(';')[0] ?? ''
  })

  it('starts empty, so a device with nothing stored reads its own defaults', async () => {
    const res = await route.GET(get({ cookie }))
    expect(res.status).toBe(200)
    expect(((await res.json()) as { entries: unknown[] }).entries).toEqual([])
  })

  it('stores the guard preferences and hands back exactly what was written', async () => {
    const value = { stopTime: '22:45', enabled: false }
    const write = await route.PUT(put({ key: 'guard', value }, { cookie }))
    expect(write.status).toBe(200)
    const read = (await (await route.GET(get({ cookie }))).json()) as {
      entries: { key: string; value: unknown; updatedAt: string }[]
    }
    const guard = read.entries.find((entry) => entry.key === 'guard')
    expect(guard?.value).toEqual(value)
    expect(typeof guard?.updatedAt).toBe('string')
  })

  it('replaces a document rather than adding a second row', async () => {
    await route.PUT(
      put(
        {
          key: 'windows',
          value: [{ id: 'w1', name: 'Finals', from: '2026-06-01', to: '2026-06-10' }],
        },
        { cookie },
      ),
    )
    await route.PUT(put({ key: 'windows', value: [] }, { cookie }))
    const read = (await (await route.GET(get({ cookie }))).json()) as {
      entries: { key: string; value: unknown }[]
    }
    expect(read.entries.filter((entry) => entry.key === 'windows')).toHaveLength(1)
    expect(read.entries.find((entry) => entry.key === 'windows')?.value).toEqual([])
  })

  it('refuses a key that is not one of the three', async () => {
    const res = await route.PUT(put({ key: 'anything', value: {} }, { cookie }))
    expect(res.status).toBe(400)
  })

  it('refuses a document too large to be one of these', async () => {
    const res = await route.PUT(
      put({ key: 'energyFit', value: { blob: 'x'.repeat(25_000) } }, { cookie }),
    )
    expect(res.status).toBe(413)
  })
})

/**
 * The app/api shim is what a browser actually reaches. Six routes shipped this week re-exporting
 * only GET while their handler answered GET and PUT, so the second method answered nothing and no
 * handler-level test could see it. This walks the shim itself.
 */
describe('the app/api route in front of the handler', () => {
  it('forwards both methods the handler answers', async () => {
    const shim = await import('../app/api/planner/day-store/route')
    expect(typeof shim.GET).toBe('function')
    expect(typeof shim.PUT).toBe('function')
  })

  it('answers a read through the shim, not a 405', async () => {
    const shim = await import('../app/api/planner/day-store/route')
    const res = await shim.GET(get())
    expect(res.status).toBe(401)
  })

  it('answers a write through the shim, not a 405', async () => {
    const shim = await import('../app/api/planner/day-store/route')
    const res = await shim.PUT(put({ key: 'guard', value: {} }))
    expect(res.status).toBe(401)
  })
})
