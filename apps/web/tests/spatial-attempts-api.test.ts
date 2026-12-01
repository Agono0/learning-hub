/** SPR-301: answered mental rotation trials are stored and read back newest first. */
import { beforeAll, describe, expect, it } from 'vitest'
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { ownerHeaders } from './helpers/principal'

const Req = (u: string | URL, init: RequestInit = {}) =>
  new Request(u, {
    ...init,
    headers: { ...ownerHeaders(), ...(init.headers as Record<string, string> | undefined) },
  })

process.env.LEARNING_HUB_DB = join(mkdtempSync(join(tmpdir(), 'lh-spatial-')), 's.db')

type Route = typeof import('../src/server/handlers/spatial/attempts/route')
let route: Route
const post = (body: unknown) =>
  route.POST(
    Req('http://localhost/api/spatial/attempts', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify(body),
    }),
  )
const get = (qs = '') => route.GET(Req(`http://localhost/api/spatial/attempts${qs}`))
const attempt = (n: number) => ({
  trialId: `t${n}`,
  userResponseCongruent: n % 2 === 0,
  isCorrect: n % 3 !== 0,
  reactionTimeMs: 1000 + n,
  angularDisparityDeg: 60,
})

beforeAll(async () => {
  route = await import('../src/server/handlers/spatial/attempts/route')
})

describe('/api/spatial/attempts', () => {
  it('starts empty', async () => {
    expect((await (await get()).json()).attempts).toEqual([])
  })
  it('stores an attempt and rounds the numbers', async () => {
    const res = await post({ ...attempt(1), reactionTimeMs: 1234.6, angularDisparityDeg: 59.6 })
    expect(res.status).toBe(201)
    const { attempt: a } = await res.json()
    expect(a).toMatchObject({ trialId: 't1', reactionTimeMs: 1235, angularDisparityDeg: 60 })
  })
  it('lists newest first and honours the limit', async () => {
    for (let n = 2; n <= 5; n++) await post(attempt(n))
    const all = (await (await get()).json()).attempts as { trialId: string }[]
    expect(all.map((a) => a.trialId)).toEqual(['t5', 't4', 't3', 't2', 't1'])
    const two = (await (await get('?limit=2')).json()).attempts as unknown[]
    expect(two).toHaveLength(2)
  })
  it('rejects bad bodies and bad limits with 400', async () => {
    expect((await post({ ...attempt(9), reactionTimeMs: -1 })).status).toBe(400)
    expect((await post({ ...attempt(9), trialId: '' })).status).toBe(400)
    expect((await post({ trialId: 'x' })).status).toBe(400)
    expect((await get('?limit=0')).status).toBe(400)
    expect((await get('?limit=500')).status).toBe(400)
  })
})
