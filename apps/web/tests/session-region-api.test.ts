/**
 * Region API (PRM-352): the first report is stored quietly, a change asks for confirmation, an
 * answer resolves the check, and a refused answer ends the session.
 */
import { beforeAll, describe, expect, it } from 'vitest'
import { OwnerRequest as Request } from './helpers/principal'
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'

process.env.LEARNING_HUB_DB = join(mkdtempSync(join(tmpdir(), 'lh-region-api-')), 'r.db')

const url = (p: string) => `http://localhost${p}`
const post = (body: unknown) => ({
  method: 'POST',
  headers: { 'content-type': 'application/json' },
  body: JSON.stringify(body),
})

type Handlers = {
  region: typeof import('@/server/handlers/auth/session-region/route')
  confirm: typeof import('@/server/handlers/auth/session-region/confirm/route')
}

let H: Handlers

beforeAll(async () => {
  H = {
    region: await import('@/server/handlers/auth/session-region/route'),
    confirm: await import('@/server/handlers/auth/session-region/confirm/route'),
  }
})

// eslint-disable-next-line @typescript-eslint/no-explicit-any -- the API returns nested checks
const readJson = async (res: Response) => (await res.json()) as Record<string, any>
const get = async (sessionId: string) =>
  readJson(await H.region.GET(new Request(url(`/api/auth/session-region?sessionId=${sessionId}`))))

const cairo = { country: 'Egypt', city: 'Cairo', lat: 30.04, lon: 31.24 }
const london = { country: 'United Kingdom', city: 'London', lat: 51.51, lon: -0.13 }

describe('GET', () => {
  it('says a session has no region yet', async () => {
    const body = await get('r1')
    expect(body.region).toBeNull()
    expect(body.open).toBeNull()
    expect(body.keepDays).toBe(30)
  })

  it('refuses a request with no session id', async () => {
    const res = await H.region.GET(new Request(url('/api/auth/session-region?sessionId=')))
    expect(res.status).toBeGreaterThanOrEqual(400)
  })
})

describe('POST', () => {
  it('stores the first region without a question', async () => {
    const body = await readJson(
      await H.region.POST(
        new Request(url('/api/auth/session-region'), post({ sessionId: 'r1', ...cairo })),
      ),
    )
    expect(body.verdict).toMatchObject({ challenge: false, region: 'Cairo, Egypt' })
    expect(body.challenge).toBeNull()
    expect((await get('r1')).region).toMatchObject({ region: 'Cairo, Egypt' })
  })

  it('asks when the region changes', async () => {
    const body = await readJson(
      await H.region.POST(
        new Request(url('/api/auth/session-region'), post({ sessionId: 'r1', ...london })),
      ),
    )
    expect(body.verdict.challenge).toBe(true)
    expect(body.challenge.toRegion).toBe('London, United Kingdom')
    expect((await get('r1')).open.toRegion).toBe('London, United Kingdom')
  })

  it('refuses a report with no place', async () => {
    const res = await H.region.POST(
      new Request(
        url('/api/auth/session-region'),
        post({ sessionId: 'r1', country: '', lat: 0, lon: 0 }),
      ),
    )
    expect(res.status).toBeGreaterThanOrEqual(400)
  })
})

describe('the answer', () => {
  it('keeps the session and marks the region confirmed', async () => {
    const open = (await get('r1')).open
    const body = await readJson(
      await H.confirm.POST(
        new Request(
          url('/api/auth/session-region/confirm'),
          post({ challengeId: open.id, outcome: 'confirmed' }),
        ),
      ),
    )
    expect(body).toMatchObject({ sessionEnds: false, revokedReason: null })
    const after = await get('r1')
    expect(after.open).toBeNull()
    expect(after.region.confirmedAt).toEqual(expect.any(String))
  })

  it('ends the session when the answer is that it was not them', async () => {
    await H.region.POST(
      new Request(url('/api/auth/session-region'), post({ sessionId: 'r2', ...cairo })),
    )
    const raised = await readJson(
      await H.region.POST(
        new Request(url('/api/auth/session-region'), post({ sessionId: 'r2', ...london })),
      ),
    )
    const body = await readJson(
      await H.confirm.POST(
        new Request(
          url('/api/auth/session-region/confirm'),
          post({ challengeId: raised.challenge.id, outcome: 'failed' }),
        ),
      ),
    )
    expect(body).toMatchObject({ sessionEnds: true, revokedReason: 'suspicious' })
  })

  it('refuses a second answer', async () => {
    const raised = await readJson(
      await H.region.POST(
        new Request(url('/api/auth/session-region'), post({ sessionId: 'r3', ...cairo })),
      ),
    )
    const second = await H.region.POST(
      new Request(url('/api/auth/session-region'), post({ sessionId: 'r3', ...london })),
    )
    const challenge = (await readJson(second)).challenge
    await H.confirm.POST(
      new Request(
        url('/api/auth/session-region/confirm'),
        post({ challengeId: challenge.id, outcome: 'confirmed' }),
      ),
    )
    const res = await H.confirm.POST(
      new Request(
        url('/api/auth/session-region/confirm'),
        post({ challengeId: challenge.id, outcome: 'failed' }),
      ),
    )
    expect(res.status).toBeGreaterThanOrEqual(400)
    expect(raised.verdict.challenge).toBe(false)
  })

  it('refuses that session on its next call, not only in the reply', async () => {
    // The reply says the session ended. This is the request that proves it: the owner's own cookie,
    // run through the same check every route runs.
    const { makeTestOwner } = await import('./helpers/principal')
    const { resolvePrincipal } = await import('@/lib/auth')
    const owner = await makeTestOwner()
    const before = resolvePrincipal(owner.request('/api/x'))
    if (!before.ok) throw new Error(`the owner session was refused: ${before.refusal}`)
    const sessionId = before.principal.sessionId!
    await H.region.POST(new Request(url('/api/auth/session-region'), post({ sessionId, ...cairo })))
    const raised = await readJson(
      await H.region.POST(
        new Request(url('/api/auth/session-region'), post({ sessionId, ...london })),
      ),
    )
    const body = await readJson(
      await H.confirm.POST(
        new Request(
          url('/api/auth/session-region/confirm'),
          post({ challengeId: raised.challenge.id, outcome: 'failed' }),
        ),
      ),
    )
    expect(body).toMatchObject({ sessionEnds: true, revokedReason: 'suspicious' })
    expect(resolvePrincipal(owner.request('/api/x'))).toMatchObject({
      ok: false,
      refusal: 'session_revoked',
    })
  })
})
