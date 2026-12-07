/**
 * /api/physio/priming: the completion handler's write, the read that makes a session visible, and
 * the refusal of a body that would store a session that did not happen. Real handlers on a temp DB.
 */
import { beforeAll, describe, expect, it } from 'vitest'
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { OwnerRequest as Request } from './helpers/principal'

process.env.LEARNING_HUB_DB = join(mkdtempSync(join(tmpdir(), 'lh-priming-handler-')), 'priming.db')

type Handler = typeof import('../src/server/handlers/physio/priming/route')
let H: Handler

beforeAll(async () => {
  H = await import('../src/server/handlers/physio/priming/route')
})

const body = (over: Record<string, unknown> = {}) => ({
  protocol: 'resonance_0_1hz',
  plannedSeconds: 120,
  practicedSeconds: 120,
  completedCycles: 12,
  taps: 4,
  startedAt: '2026-12-07T09:00:00.000Z',
  endedAt: '2026-12-07T09:02:00.000Z',
  source: 'physiology',
  tzOffset: -120,
  ...over,
})

const post = (payload: unknown) =>
  H.POST(
    new Request('http://localhost/api/physio/priming', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify(payload),
    }),
  )

const get = (query = '') => H.GET(new Request(`http://localhost/api/physio/priming${query}`))

describe('POST /api/physio/priming', () => {
  it('stores a finished session and answers 201 with the row', async () => {
    const res = await post(body())
    expect(res.status).toBe(201)
    const { session } = (await res.json()) as {
      session: { id: string; protocol: string; practicedSeconds: number; source: string }
    }
    expect(session.id.startsWith('prs_')).toBe(true)
    expect(session).toMatchObject({
      protocol: 'resonance_0_1hz',
      practicedSeconds: 120,
      source: 'physiology',
    })
  })

  it('refuses a session that stopped before its planned end', async () => {
    const res = await post(body({ practicedSeconds: 30 }))
    expect(res.status).toBe(400)
    const detail = (await res.json()) as { detail: Array<{ path: string }> }
    expect(detail.detail.map((d) => d.path)).toContain('practicedSeconds')
  })

  it('refuses an end before the start and a protocol the app does not have', async () => {
    expect((await post(body({ endedAt: '2026-12-07T08:00:00.000Z' }))).status).toBe(400)
    expect((await post(body({ protocol: 'wim_hof' }))).status).toBe(400)
  })

  it('refuses an anonymous write', async () => {
    const res = await H.POST(
      new globalThis.Request('http://localhost/api/physio/priming', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify(body()),
      }),
    )
    expect(res.status).toBe(401)
  })
})

describe('GET /api/physio/priming', () => {
  it('returns the sessions the completion handler wrote, newest first, with a summary', async () => {
    await post(body({ startedAt: '2026-12-06T09:00:00.000Z', endedAt: '2026-12-06T09:02:00.000Z' }))
    await post(
      body({
        protocol: 'box_focus',
        plannedSeconds: 96,
        practicedSeconds: 96,
        completedCycles: 6,
        taps: 0,
        startedAt: '2026-12-07T10:00:00.000Z',
        endedAt: '2026-12-07T10:01:36.000Z',
        source: 'review',
      }),
    )

    const res = await get('?limit=10&tzOffset=-120')
    expect(res.status).toBe(200)
    const read = (await res.json()) as {
      sessions: Array<{ protocol: string; source: string }>
      summary: { sessions: number; pacedMinutes: number; lastProtocol: string }
    }
    expect(read.sessions[0]).toMatchObject({ protocol: 'box_focus', source: 'review' })
    expect(read.summary.sessions).toBeGreaterThanOrEqual(2)
    expect(read.summary.lastProtocol).toBe('box_focus')
  })

  it('clamps a limit past the read range instead of failing', async () => {
    const res = await get('?limit=9999')
    expect(res.status).toBe(200)
    const read = (await res.json()) as { sessions: unknown[] }
    expect(read.sessions.length).toBeLessThanOrEqual(100)
  })

  it('refuses an anonymous read', async () => {
    const res = await H.GET(new globalThis.Request('http://localhost/api/physio/priming'))
    expect(res.status).toBe(401)
  })
})
