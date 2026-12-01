/**
 * Metadata policy API (ENC-160 to ENC-163): the two inference lists, the buckets, and the timing with
 * the sentence that admits what remains visible.
 */
import { beforeAll, describe, expect, it } from 'vitest'
import { ownerHeaders } from './helpers/principal'

const Req = (u: string | URL, init: RequestInit = {}) =>
  new Request(u, {
    ...init,
    headers: { ...ownerHeaders(), ...(init.headers as Record<string, string> | undefined) },
  })

type Handlers = { policy: typeof import('@/server/handlers/vault/metadata-policy/route') }
let H: Handlers

beforeAll(async () => {
  H = { policy: await import('@/server/handlers/vault/metadata-policy/route') }
})

describe('GET /api/vault/metadata-policy', () => {
  it('answers with both lists, the buckets and the timing', async () => {
    const res = await H.policy.GET(Req('http://localhost/api/vault/metadata-policy'))
    const body = await res.json()
    expect(res.status).toBe(200)
    expect(body.learnable.map((r: { field: string }) => r.field)).toContain('syncPattern')
    expect(body.notLearnable.map((r: { field: string }) => r.field)).toEqual([
      'titles',
      'fieldNames',
      'values',
      'kinds',
    ])
    expect(body.buckets[0]).toBe(256)
    expect(body.maxItemBytes).toBe(1048576)
    expect(body.timing.batchIntervalMs).toBe(5000)
    expect(body.timing.remainingKey).toBe('metadata.timing.remaining')
  })
})
