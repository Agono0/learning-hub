/**
 * The capture write path enforces the QCP-010 burst limit (spec 17.6 CAP-009 rule 3).
 *
 * Thirty captures in a minute go through. The next one is a 429 with Retry-After and a retry time,
 * nothing is stored for it, and a repeat of an item already stored is still answered.
 */
import { beforeAll, describe, expect, it } from 'vitest'
import { OwnerRequest as Request } from './helpers/principal'
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { BURST_LIMIT_PER_MINUTE } from '@learning-hub/core/capture/limits'

process.env.LEARNING_HUB_DB = join(mkdtempSync(join(tmpdir(), 'lh-capture-lim-')), 'test.db')

let route: typeof import('../src/server/handlers/hud/capture/route')
let db: typeof import('@learning-hub/db')

beforeAll(async () => {
  db = await import('@learning-hub/db')
  route = await import('../src/server/handlers/hud/capture/route')
})

const post = (body: unknown) =>
  route.POST(
    new Request('http://localhost/api/hud/capture', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify(body),
    }),
  )

describe('CAP-009 rule 3: a burst gets a retry time', () => {
  it('lets the limit through, then answers 429 with Retry-After and stores nothing', async () => {
    for (let i = 0; i < BURST_LIMIT_PER_MINUTE; i++) {
      const res = await post({ text: `note ${i}`, clientId: `c${i}` })
      expect(res.status).toBe(200)
    }
    const before = db.listAllQuickCaptures(100, true).length
    const over = await post({ text: 'one too many', clientId: 'over' })
    expect(over.status).toBe(429)
    expect(over.headers.get('retry-after')).toBe('60')
    const body = await over.json()
    expect(body).toMatchObject({
      ok: false,
      code: 'rate_limit',
      retryAfterMs: 60_000,
      retryable: true,
    })
    expect(db.listAllQuickCaptures(100, true)).toHaveLength(before)
  })

  it('still answers a repeat of an item that was stored', async () => {
    const repeat = await post({ text: 'note 0', clientId: 'c0' })
    expect(repeat.status).toBe(200)
    expect((await repeat.json()).duplicate).toBe(true)
  })
})
