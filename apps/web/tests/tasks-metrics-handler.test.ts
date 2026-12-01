/**
 * /api/tasks-metrics (TKM-101): the merge-vs-replace upsert contract and
 * range reads. Harness shape copied from apps/web/tests/insights-handler.test.ts:
 * a temp LEARNING_HUB_DB is set before the handler module is imported.
 */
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

const tempDbFile = join(mkdtempSync(join(tmpdir(), 'lh-tasks-metrics-test-')), 'metrics.db')
process.env.LEARNING_HUB_DB = tempDbFile

type Handler = typeof import('../src/server/handlers/tasks-metrics/route')
let H: Handler

type Day = {
  day: string
  metrics: Record<string, number>
  impact: number | null
  energy: number | null
  reflection: string | null
  createdAt: string
  updatedAt: string
}

async function post(body: unknown): Promise<{ status: number; json: Record<string, unknown> }> {
  const res = await H.POST(
    Req('http://localhost/api/tasks-metrics', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify(body),
    }),
  )
  return { status: res.status, json: (await res.json()) as Record<string, unknown> }
}

async function get(query = ''): Promise<{ status: number; days: Day[] }> {
  const res = await H.GET(Req(`http://localhost/api/tasks-metrics${query}`))
  return { status: res.status, days: ((await res.json()) as { days: Day[] }).days }
}

beforeAll(async () => {
  H = await import('../src/server/handlers/tasks-metrics/route')
})

describe('POST upsert: metrics merge per key, the rest replace when given', () => {
  it('creates a fresh day with every field stored', async () => {
    const { status, json } = await post({
      day: '2026-11-01',
      metrics: { reviews: 3, focus: 50 },
      impact: 2,
      energy: 1,
      reflection: 'slow morning',
    })
    expect(status).toBe(200)
    const day = json.day as Day
    expect(day.metrics).toEqual({ reviews: 3, focus: 50 })
    expect(day.impact).toBe(2)
    expect(day.energy).toBe(1)
    expect(day.reflection).toBe('slow morning')
  })

  it('merges metrics by per-key addition and keeps fields that are omitted', async () => {
    await post({ day: '2026-11-05', metrics: { reviews: 3, focus: 50 }, impact: 2, energy: 1 })
    const { json } = await post({ day: '2026-11-05', metrics: { reviews: 2, cards: 9 } })
    const day = json.day as Day
    expect(day.metrics).toEqual({ reviews: 5, focus: 50, cards: 9 })
    expect(day.impact).toBe(2)
    expect(day.energy).toBe(1)
  })

  it('replaces impact, energy and reflection when given, and null clears them', async () => {
    await post({ day: '2026-11-02', impact: 1, energy: 2, reflection: 'draft' })
    const replaced = await post({ day: '2026-11-02', impact: 4, reflection: 'final' })
    let day = replaced.json.day as Day
    expect(day.impact).toBe(4)
    expect(day.energy).toBe(2)
    expect(day.reflection).toBe('final')
    const cleared = await post({ day: '2026-11-02', impact: null, reflection: null })
    day = cleared.json.day as Day
    expect(day.impact).toBeNull()
    expect(day.reflection).toBeNull()
    expect(day.energy).toBe(2)
  })

  it('keeps createdAt across upserts', async () => {
    const first = await post({ day: '2026-11-03', metrics: { reviews: 1 } })
    const second = await post({ day: '2026-11-03', metrics: { reviews: 1 } })
    expect((second.json.day as Day).createdAt).toBe((first.json.day as Day).createdAt)
  })

  it('rejects an out-of-range impact with a JSON 400', async () => {
    const { status, json } = await post({ day: '2026-11-04', impact: 5 })
    expect(status).toBe(400)
    expect(json.error).toBe('Invalid request body')
  })
})

describe('GET range reads', () => {
  it('returns days sorted, with from and to inclusive', async () => {
    await post({ day: '2026-11-10', metrics: { reviews: 1 } })
    await post({ day: '2026-11-12', metrics: { reviews: 1 } })
    await post({ day: '2026-11-14', metrics: { reviews: 1 } })
    const { status, days } = await get('?from=2026-11-10&to=2026-11-12')
    expect(status).toBe(200)
    expect(days.map((d) => d.day)).toEqual(['2026-11-10', '2026-11-12'])
  })

  it('returns every stored day when no window is given', async () => {
    const { days } = await get()
    expect(days.length).toBeGreaterThanOrEqual(6)
    const sorted = [...days.map((d) => d.day)].sort()
    expect(days.map((d) => d.day)).toEqual(sorted)
  })
})
