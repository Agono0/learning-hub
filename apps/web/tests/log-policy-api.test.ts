/**
 * Log policy API (ENC-1000, ENC-1001): the five allowed fields, the redacted ones with a reason each,
 * the debug additions and its hour.
 */
import { beforeAll, describe, expect, it } from 'vitest'
import { ownerHeaders } from './helpers/principal'

const Req = (u: string | URL, init: RequestInit = {}) =>
  new Request(u, {
    ...init,
    headers: { ...ownerHeaders(), ...(init.headers as Record<string, string> | undefined) },
  })

type Handlers = { policy: typeof import('@/server/handlers/vault/log-policy/route') }
let H: Handlers

beforeAll(async () => {
  H = { policy: await import('@/server/handlers/vault/log-policy/route') }
})

describe('GET /api/vault/log-policy', () => {
  it('answers with the five allowed fields and the redacted ones', async () => {
    const res = await H.policy.GET(Req('http://localhost/api/vault/log-policy'))
    const body = await res.json()
    expect(res.status).toBe(200)
    expect(body.allowed.map((a: { field: string }) => a.field)).toEqual([
      'itemId',
      'action',
      'actorId',
      'at',
      'resultCode',
    ])
    expect(body.redacted.map((r: { field: string }) => r.field)).toEqual([
      'value',
      'fileName',
      'note',
      'body',
      'message',
    ])
    expect(body.debugTtlMinutes).toBe(60)
    expect(body.reviewKey).toBe('logs.review.value')
  })
})
