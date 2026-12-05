/**
 * /api/coherence/priming handler: a completed priming session is stored, read back as the newest
 * one, and a body outside the ranges the engine can produce is refused rather than written.
 * Runs the real handler against a temp database.
 */
import { beforeAll, describe, expect, it } from 'vitest'
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { OwnerRequest as Request } from './helpers/principal'

process.env.LEARNING_HUB_DB = join(mkdtempSync(join(tmpdir(), 'lh-priming-handler-')), 'priming.db')

type Handler = typeof import('../src/server/handlers/coherence/priming/route')
let H: Handler

beforeAll(async () => {
  H = await import('../src/server/handlers/coherence/priming/route')
})

const body = (overrides: Record<string, unknown> = {}) => ({
  protocol: 'resonance_0_1hz',
  startedAt: '2026-12-05T03:00:00.000Z',
  completedAt: '2026-12-05T03:02:00.000Z',
  durationSeconds: 120,
  source: 'review',
  ...overrides,
})

const post = (payload: unknown) =>
  H.POST(
    new Request('http://localhost/api/coherence/priming', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify(payload),
    }),
  )

const get = (query = '') => H.GET(new Request(`http://localhost/api/coherence/priming${query}`))

describe('POST /api/coherence/priming', () => {
  it('stores a completed session and answers with the row it wrote', async () => {
    const res = await post(body())
    expect(res.status).toBe(201)
    const { session } = (await res.json()) as {
      session: { id: number; source: string; durationSeconds: number }
    }
    expect(session.id).toBeGreaterThan(0)
    expect(session.source).toBe('review')
    expect(session.durationSeconds).toBe(120)
  })

  it('refuses an estimated HRV figure instead of silently trimming it', async () => {
    // The studio's coherence ratio comes from a breath-generated interval stream. Storing it
    // would turn an estimate into a measurement, so the contract has no field for it and a body
    // that carries one is refused.
    const withMetrics = await post(body({ metrics: { coherenceRatio: 0.42 } }))
    expect(withMetrics.status).toBe(400)
    expect((await post(body({ source: 'elsewhere' }))).status).toBe(400)
    expect((await post(body({ durationSeconds: 0 }))).status).toBe(400)
  })
})

describe('GET /api/coherence/priming', () => {
  it('reports the count and the newest session, newest first', async () => {
    await post(body({ completedAt: '2026-12-05T05:02:00.000Z', source: 'physiology' }))
    const res = await get('?limit=5')
    expect(res.status).toBe(200)
    const data = (await res.json()) as {
      total: number
      last: { source: string } | null
      sessions: Array<{ source: string }>
    }
    expect(data.total).toBeGreaterThanOrEqual(2)
    expect(data.last?.source).toBe('physiology')
    expect(data.sessions.length).toBeGreaterThanOrEqual(2)
  })
})
