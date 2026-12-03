/** /api/notifications/snooze against an isolated temp database. */
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { beforeAll, describe, expect, it } from 'vitest'
import { ownerInit } from './helpers/principal'
import { OwnerRequest as Request } from './helpers/principal'

process.env.LEARNING_HUB_DB = join(mkdtempSync(join(tmpdir(), 'lh-snooze-')), 'api.db')
let h: typeof import('@/server/handlers/notifications/snooze/route')
beforeAll(async () => {
  h = await import('@/server/handlers/notifications/snooze/route')
})
const u = 'http://localhost/api/notifications/snooze'
const send = (method: string, body?: unknown) => ({
  method,
  headers: { 'Content-Type': 'application/json' },
  body: body === undefined ? undefined : JSON.stringify(body),
})
const item = { channel: 'review_due', title: 'Cards due', preset: '1h', zone: 'UTC' }

describe('snooze api', () => {
  it('snoozes for the preset, lists, cancels', async () => {
    const before = Date.now()
    const res = await h.POST(new Request(u, ownerInit(send('POST', item))))
    expect(res.status).toBe(200)
    const { snooze } = (await res.json()) as { snooze: { id: number; until: string } }
    const delta = new Date(snooze.until).getTime() - before
    expect(delta).toBeGreaterThan(59 * 60_000)
    expect(delta).toBeLessThan(61 * 60_000)
    const list = (await (await h.GET(new Request(u, ownerInit()))).json()) as {
      snoozes: unknown[]
      due: unknown[]
    }
    expect(list.snoozes).toHaveLength(1)
    expect(list.due).toHaveLength(0)
    const del = await h.DELETE(new Request(`${u}?id=${snooze.id}`, ownerInit({ method: 'DELETE' })))
    expect(((await del.json()) as { snoozes: unknown[] }).snoozes).toHaveLength(0)
  })
  it('tomorrow morning lands after now, and bad input is refused', async () => {
    const res = await h.POST(
      new Request(
        u,
        ownerInit(
          send('POST', { ...item, preset: 'until_tomorrow_morning', zone: 'Africa/Cairo' }),
        ),
      ),
    )
    const { snooze } = (await res.json()) as { snooze: { until: string } }
    expect(new Date(snooze.until).getTime()).toBeGreaterThan(Date.now())
    expect(
      (await h.POST(new Request(u, ownerInit(send('POST', { ...item, channel: 'nope' }))))).status,
    ).toBe(422)
    expect(
      (await h.POST(new Request(u, ownerInit(send('POST', { ...item, zone: 'Mars/Base' })))))
        .status,
    ).toBe(400)
    expect(
      (await h.POST(new Request(u, ownerInit(send('POST', { ...item, preset: '5h' }))))).status,
    ).toBe(400)
  })
})
