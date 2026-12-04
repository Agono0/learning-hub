/**
 * /api/schedule/next-session — the sitting `/schedule` shows.
 *
 * Against an isolated temp database: no session is refused, an owner gets a sitting shaped like the
 * card expects (headline, cards, break), and the route never claims a limit it has no evidence for
 * on an empty history.
 */
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { beforeAll, describe, expect, it } from 'vitest'

process.env.LEARNING_HUB_DB = join(mkdtempSync(join(tmpdir(), 'lh-t1-next-')), 'api.db')

let route: typeof import('@/server/handlers/schedule/next-session/route')
let shim: typeof import('../app/api/schedule/next-session/route')
let pair: typeof import('@/server/handlers/auth/pair/route')
let dbm: typeof import('@learning-hub/db')

beforeAll(async () => {
  dbm = await import('@learning-hub/db')
  route = await import('@/server/handlers/schedule/next-session/route')
  shim = await import('../app/api/schedule/next-session/route')
  pair = await import('@/server/handlers/auth/pair/route')
  await dbm.initDb({ path: process.env.LEARNING_HUB_DB })
})

const HEADERS = { host: 'localhost:3000', 'sec-fetch-site': 'same-origin' }

const get = (headers: Record<string, string> = {}) =>
  new Request('http://localhost:3000/api/schedule/next-session', {
    headers: { ...HEADERS, ...headers },
  })

interface Body {
  next: {
    cards: number[]
    headline: string
    breakMinutes: number
    perSession: number | null
    furtherSessions: number
  }
  report: { headline: string; caveats: string[] }
  dueCount: number
  knee: { verdict: string }
  usableSessions: number
}

describe('identity', () => {
  it('refuses a read with no session', async () => {
    expect((await route.GET(get())).status).toBe(401)
  })

  it('is reachable through the app/api route, not only the handler', async () => {
    expect(typeof shim.GET).toBe('function')
    expect((await shim.GET(get())).status).toBe(401)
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

  it('answers with a sitting the card can render', async () => {
    const res = await route.GET(get({ cookie }))
    expect(res.status).toBe(200)
    const body = (await res.json()) as Body
    expect(Array.isArray(body.next.cards)).toBe(true)
    expect(typeof body.next.headline).toBe('string')
    expect(body.next.headline.length).toBeGreaterThan(0)
    expect(body.next.breakMinutes).toBeGreaterThan(0)
    expect(typeof body.dueCount).toBe('number')
    expect(body.report.caveats.length).toBeGreaterThan(0)
  })

  it('offers no per-sitting limit on a history too thin to support one', async () => {
    const body = (await (await route.GET(get({ cookie }))).json()) as Body
    expect(body.usableSessions).toBe(0)
    expect(body.next.perSession).toBeNull()
    expect(body.next.furtherSessions).toBe(0)
  })
})
