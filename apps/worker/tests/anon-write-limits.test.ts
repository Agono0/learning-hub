import { beforeEach, describe, expect, it } from 'vitest'
import worker from '../src/index'
import { readJsonCapped, JSON_BODY_MAX_BYTES } from '../src/body'
import { rateLimited, resetRateLimits } from '../src/rate-limit'

const post = (path: string, body: string, ip = '1.1.1.1') =>
  new Request(`https://w.test${path}`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', 'CF-Connecting-IP': ip },
    body,
  })

beforeEach(() => resetRateLimits())

describe('capped JSON bodies', () => {
  it('rejects bodies over the cap with 413', async () => {
    const big = JSON.stringify({ t: 'x'.repeat(JSON_BODY_MAX_BYTES + 10) })
    for (const path of [
      '/api/v1/rooms/create',
      '/api/v1/auth/register-key',
      '/api/v1/library/download',
      '/api/v1/stats/sync',
    ]) {
      const res = await worker.fetch(post(path, big), {} as never)
      expect(res.status, path).toBe(413)
    }
  })

  it('readJsonCapped: empty is null, bad JSON is 400', async () => {
    expect(await readJsonCapped(post('/x', ''))).toEqual({ ok: true, value: null })
    expect(await readJsonCapped(post('/x', '{nope'))).toEqual({ ok: false, status: 400 })
  })
})

describe('anonymous create rate limit', () => {
  it('429s one client after its budget, other clients unaffected', async () => {
    const env = { STUDY_ROOM: undefined } as never
    let last = 0
    for (let i = 0; i < 25; i++) {
      last = (await worker.fetch(post('/api/v1/rooms/create', '{}'), env)).status
    }
    expect(last).toBe(429)
    const other = await worker.fetch(post('/api/v1/rooms/create', '{}', '2.2.2.2'), env)
    expect(other.status).toBe(503)
  })

  it('window resets', () => {
    for (let i = 0; i < 3; i++) expect(rateLimited('k', 3, 1000, 0)).toBe(false)
    expect(rateLimited('k', 3, 1000, 10)).toBe(true)
    expect(rateLimited('k', 3, 1000, 2000)).toBe(false)
  })
})

describe('raid ids', () => {
  it('are 128-bit random and unique', async () => {
    const ids = new Set<string>()
    const env = {
      BOSS_RAID: {
        idFromName: () => ({}),
        get: () => ({ fetch: async () => new Response('{}') }),
      },
    } as never
    for (let i = 0; i < 5; i++) {
      const res = await worker.fetch(post('/api/v1/raids/create', '{}', `3.3.3.${i}`), env)
      const { raidId } = (await res.json()) as { raidId: string }
      expect(raidId).toMatch(/^raid_[0-9a-f]{32}$/)
      ids.add(raidId)
    }
    expect(ids.size).toBe(5)
  })
})
