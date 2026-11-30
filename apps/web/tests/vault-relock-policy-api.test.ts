/**
 * Relock policy API (ENC-1052, ENC-1053): the idle choices and their default, the background period
 * and its deferral ceiling, and the two admitted costs.
 */
import { beforeAll, describe, expect, it } from 'vitest'

type Handlers = { policy: typeof import('@/server/handlers/vault/relock-policy/route') }
let H: Handlers

beforeAll(async () => {
  H = { policy: await import('@/server/handlers/vault/relock-policy/route') }
})

describe('GET /api/vault/relock-policy', () => {
  it('answers with the choices, the defaults and the limits', async () => {
    const res = await H.policy.GET(new Request('http://localhost/api/vault/relock-policy'))
    const body = await res.json()
    expect(res.status).toBe(200)
    expect(body.idle.defaultMs).toBe(120000)
    expect(body.idle.choices).toEqual([30000, 60000, 120000, 300000, 900000, 1800000])
    expect(body.background.defaultMs).toBe(15000)
    expect(body.background.maxDeferralMs).toBe(120000)
    expect(body.limits.idleKey).toBe('relock.limit.idle')
    expect(body.limits.zeroKey).toBe('relock.limit.zero')
  })
})
