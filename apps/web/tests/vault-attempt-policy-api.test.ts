/**
 * Attempt policy API (ENC-1044, ENC-1045): three free tries, five seconds on the fourth, a doubling
 * wait capped at fifteen minutes, and both admitted limits.
 */
import { beforeAll, describe, expect, it } from 'vitest'

type Handlers = { policy: typeof import('@/server/handlers/vault/attempt-policy/route') }
let H: Handlers

beforeAll(async () => {
  H = { policy: await import('@/server/handlers/vault/attempt-policy/route') }
})

describe('GET /api/vault/attempt-policy', () => {
  it('answers with the schedule the code applies', async () => {
    const res = await H.policy.GET(new Request('http://localhost/api/vault/attempt-policy'))
    const body = await res.json()
    expect(res.status).toBe(200)
    expect(body.freeTries).toBe(3)
    expect(body.schedule.slice(0, 5)).toEqual([
      { attempt: 1, waitMs: 0 },
      { attempt: 2, waitMs: 0 },
      { attempt: 3, waitMs: 0 },
      { attempt: 4, waitMs: 5000 },
      { attempt: 5, waitMs: 10000 },
    ])
    expect(body.maxWaitMs).toBe(900000)
    expect(body.schedule[11].waitMs).toBe(900000)
    expect(body.limits.copyKey).toBe('attempts.limit.copy')
  })
})
