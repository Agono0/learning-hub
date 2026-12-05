/**
 * /api/analogy-progress (spec 39 file 08, APT-801), against an isolated temp database:
 * the owner comes from the verified session, a body that carries an identity field is
 * refused, and a snapshot round-trips per suite.
 */
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { beforeAll, describe, expect, it } from 'vitest'

process.env.LEARNING_HUB_DB = join(mkdtempSync(join(tmpdir(), 'lh-apt801-')), 'api.db')

let route: typeof import('@/server/handlers/analogy-progress/route')
let pair: typeof import('@/server/handlers/auth/pair/route')
let auth: typeof import('@/lib/auth')
let dbm: typeof import('@learning-hub/db')

beforeAll(async () => {
  dbm = await import('@learning-hub/db')
  route = await import('@/server/handlers/analogy-progress/route')
  pair = await import('@/server/handlers/auth/pair/route')
  auth = await import('@/lib/auth')
  await dbm.initDb({ path: process.env.LEARNING_HUB_DB })
})

const ctx = { params: Promise.resolve({}) }
const HEADERS = { host: 'localhost:3000', 'sec-fetch-site': 'same-origin' }

const get = (query: string, headers: Record<string, string> = {}) =>
  new Request(`http://localhost:3000/api/analogy-progress${query}`, {
    headers: { ...HEADERS, ...headers },
  })

const post = (body: unknown, headers: Record<string, string> = {}) =>
  new Request('http://localhost:3000/api/analogy-progress', {
    method: 'POST',
    headers: { ...HEADERS, 'content-type': 'application/json', ...headers },
    body: JSON.stringify(body),
  })

describe('identity', () => {
  it('refuses a read and a write with no session', async () => {
    const read = await route.GET(get('?suiteId=suite-a'), ctx)
    expect(read.status).toBe(401)
    const write = await route.POST(post({ suiteId: 'suite-a', surface: 'analogy' }), ctx)
    expect(write.status).toBe(401)
  })
})

describe('with an owner session', () => {
  let cookie = ''

  it('pairs an owner and keeps the session cookie', async () => {
    const issued = dbm.issuePairing({ owner: { mode: 'fresh' }, issuedVia: 'cli' })
    const res = await pair.POST(
      new Request('http://localhost:3000/api/auth/pair', {
        method: 'POST',
        headers: { ...HEADERS, 'content-type': 'application/json' },
        body: JSON.stringify({ secret: issued.secret, deviceLabel: 'Test browser' }),
      }),
      ctx,
    )
    expect(res.status).toBe(201)
    const setCookie = res.headers.get('set-cookie')!
    cookie = setCookie.split(';')[0]!
    expect(auth.readCookie(cookie, auth.SESSION_COOKIE)).toBeTruthy()
  })

  it('round-trips a snapshot per suite', async () => {
    const empty = await (await route.GET(get('?suiteId=suite-a', { cookie }), ctx)).json()
    expect(empty.progress).toBeNull()

    const saved = await (
      await route.POST(
        post(
          {
            suiteId: 'suite-a',
            surface: 'apprenticeship',
            stage: 3,
            traceId: 'trace-2',
            principleIds: ['principle-1'],
            answers: { prompt_1: 'option_1' },
            apprenticeshipScore: 62,
          },
          { cookie },
        ),
        ctx,
      )
    ).json()
    expect(saved.ok).toBe(true)
    expect(saved.progress.suiteId).toBe('suite-a')
    expect(saved.progress.principleIds).toEqual(['principle-1'])

    const read = await (await route.GET(get('?suiteId=suite-a', { cookie }), ctx)).json()
    expect(read.progress.stage).toBe(3)
    expect(read.progress.answers).toEqual({ prompt_1: 'option_1' })
    expect(read.progress.apprenticeshipScore).toBe(62)

    const other = await (await route.GET(get('?suiteId=suite-b', { cookie }), ctx)).json()
    expect(other.progress).toBeNull()
  })

  it('refuses a body that carries an identity field, so no client can pick the owner', async () => {
    for (const field of ['owner', 'actorId', 'learnerId']) {
      const res = await route.POST(
        post({ suiteId: 'suite-a', surface: 'analogy', [field]: 'someone-else' }, { cookie }),
        ctx,
      )
      expect(res.status).toBe(400)
    }
  })

  it('rejects an unknown surface and an out-of-range stage', async () => {
    const badSurface = await route.POST(
      post({ suiteId: 'suite-a', surface: 'grid' }, { cookie }),
      ctx,
    )
    expect(badSurface.status).toBe(400)
    const badStage = await route.POST(
      post({ suiteId: 'suite-a', surface: 'analogy', stage: 9 }, { cookie }),
      ctx,
    )
    expect(badStage.status).toBe(400)
  })
})
