/**
 * Metadata policy API (ENC-160 to ENC-163): the two inference lists and the timing with the sentence
 * that admits what remains visible. It reports no size buckets, because sealed items never leave the
 * device, so no server can see a ciphertext length (ENC-161).
 */
import { beforeAll, describe, expect, it } from 'vitest'

type Handlers = { policy: typeof import('@/server/handlers/vault/metadata-policy/route') }
let H: Handlers

beforeAll(async () => {
  H = { policy: await import('@/server/handlers/vault/metadata-policy/route') }
})

describe('GET /api/vault/metadata-policy', () => {
  it('answers with both lists and the timing, and claims no size buckets', async () => {
    const res = await H.policy.GET(new Request('http://localhost/api/vault/metadata-policy'))
    const body = await res.json()
    expect(res.status).toBe(200)
    expect(body.learnable.map((r: { field: string }) => r.field)).toContain('syncPattern')
    expect(body.learnable.map((r: { field: string }) => r.field)).not.toContain('sizes')
    expect(body.notLearnable.map((r: { field: string }) => r.field)).toEqual([
      'titles',
      'fieldNames',
      'values',
      'kinds',
    ])
    expect(body.buckets).toBeUndefined()
    expect(body.maxItemBytes).toBeUndefined()
    expect(body.timing.batchIntervalMs).toBe(5000)
    expect(body.timing.remainingKey).toBe('metadata.timing.remaining')
  })
})
