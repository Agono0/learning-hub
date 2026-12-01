/**
 * /api/physio handler: range rejection, future dates, partial saves with an
 * explicit `clear` list, and DELETE by date. Runs real handlers on a temp DB.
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

process.env.LEARNING_HUB_DB = join(mkdtempSync(join(tmpdir(), 'lh-physio-handler-')), 'physio.db')

type Handler = typeof import('../src/server/handlers/physio/route')
let H: Handler

beforeAll(async () => {
  H = await import('../src/server/handlers/physio/route')
})

const post = (body: unknown) =>
  H.POST(
    Req('http://localhost/api/physio', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify(body),
    }),
  )

const del = (date?: string) =>
  H.DELETE(
    Req(`http://localhost/api/physio${date === undefined ? '' : `?date=${date}`}`, {
      method: 'DELETE',
    }),
  )

describe('POST /api/physio validation', () => {
  it('rejects out-of-range and fractional values with 400 and a detail path', async () => {
    const res = await post({ date: '2026-01-05', sleepHours: 99 })
    expect(res.status).toBe(400)
    const body = (await res.json()) as { error: string; detail: Array<{ path: string }> }
    expect(body.error).toBe('Invalid request body')
    expect(body.detail.map((d) => d.path)).toContain('sleepHours')

    expect((await post({ date: '2026-01-05', sleepQuality: 3.5 })).status).toBe(400)
    expect((await post({ date: '2026-01-05', caffeineCutoffHour: 24 })).status).toBe(400)
    expect((await post({ date: '2026-01-05', exerciseMinutes: 601 })).status).toBe(400)
  })

  it('rejects notes over 1000 characters and accepts exactly 1000', async () => {
    expect((await post({ date: '2026-01-05', notes: 'x'.repeat(1001) })).status).toBe(400)
    expect((await post({ date: '2026-01-05', notes: 'x'.repeat(1000) })).status).toBe(201)
  })

  it('rejects a future date and an impossible date', async () => {
    const future = await post({ date: '2999-01-01', sleepHours: 7 })
    expect(future.status).toBe(400)
    const body = (await future.json()) as { detail: Array<{ path: string; message: string }> }
    expect(body.detail[0]).toMatchObject({ path: 'date', message: 'date cannot be in the future' })
    expect((await post({ date: '2026-02-30', sleepHours: 7 })).status).toBe(400)
  })
})

describe('POST /api/physio merge and clear', () => {
  it('returns 201 on create, then 200 on update, keeping fields the request leaves null', async () => {
    const first = await post({ date: '2026-02-01', sleepHours: 7, arousal: 6, notes: 'a' })
    expect(first.status).toBe(201)
    const second = await post({ date: '2026-02-01', sleepHours: 8, arousal: null })
    expect(second.status).toBe(200)
    const { log, created } = (await second.json()) as {
      log: { sleepHours: number; arousal: number; notes: string }
      created: boolean
    }
    expect(created).toBe(false)
    expect(log).toMatchObject({ sleepHours: 8, arousal: 6, notes: 'a' })
  })

  it('clear empties only the listed fields', async () => {
    await post({ date: '2026-02-02', sleepHours: 7, arousal: 6, notes: 'oops' })
    const res = await post({ date: '2026-02-02', clear: ['notes'] })
    expect(res.status).toBe(200)
    const { log } = (await res.json()) as {
      log: { sleepHours: number; arousal: number; notes: string | null }
    }
    expect(log).toMatchObject({ sleepHours: 7, arousal: 6, notes: null })
  })

  it('rejects a field that is both set and cleared, and an unknown clear name', async () => {
    expect((await post({ date: '2026-02-03', sleepHours: 7, clear: ['sleepHours'] })).status).toBe(
      400,
    )
    expect((await post({ date: '2026-02-03', clear: ['mood'] })).status).toBe(400)
  })
})

describe('DELETE /api/physio', () => {
  it('removes a day, then answers 404 for it', async () => {
    await post({ date: '2026-02-10', sleepHours: 6 })
    const ok = await del('2026-02-10')
    expect(ok.status).toBe(200)
    expect(await ok.json()).toEqual({ deleted: true, date: '2026-02-10' })
    expect((await del('2026-02-10')).status).toBe(404)
  })

  it('answers 400 for a missing or invalid date', async () => {
    expect((await del()).status).toBe(400)
    expect((await del('2026-02-30')).status).toBe(400)
  })
})

describe('GET /api/physio', () => {
  it('returns the caffeine cutoff hour without advice text', async () => {
    const res = await H.GET(Req('http://localhost/api/physio?bedtime=22'))
    const data = (await res.json()) as { insights: { caffeine: Record<string, unknown> } }
    expect(data.insights.caffeine).toEqual({ cutoffHour: 14 })
  })

  it('history=N returns that many rows (capped), and a bad value falls back to the default', async () => {
    for (let d = 10; d <= 14; d++) await post({ date: `2026-01-${d}`, sleepHours: 6 })
    const get = async (q: string) =>
      (
        (await (await H.GET(Req(`http://localhost/api/physio${q}`))).json()) as {
          history: unknown[]
        }
      ).history.length
    expect(await get('?history=2')).toBe(2)
    expect(await get('?history=abc')).toBeGreaterThanOrEqual(5)
    expect(await get('?history=0')).toBe(1)
  })
})
