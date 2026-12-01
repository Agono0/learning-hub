/** /api/streak-pauses and /api/calendar-feeds against an isolated temp database. */
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { beforeAll, describe, expect, it } from 'vitest'
import { ownerInit } from './helpers/principal'

process.env.LEARNING_HUB_DB = join(mkdtempSync(join(tmpdir(), 'lh-time-prefs-')), 'api.db')

let pauses: typeof import('@/server/handlers/streak-pauses/route')
let feeds: typeof import('@/server/handlers/calendar-feeds/route')
beforeAll(async () => {
  pauses = await import('@/server/handlers/streak-pauses/route')
  feeds = await import('@/server/handlers/calendar-feeds/route')
})

const send = (method: string, body?: unknown) => ({
  method,
  headers: { 'Content-Type': 'application/json' },
  body: body === undefined ? undefined : JSON.stringify(body),
})
const day = (offset: number) =>
  new Date(Date.now() + offset * 86_400_000).toISOString().slice(0, 10)

describe('streak pauses', () => {
  it('adds a future pause, refuses overlap and past, and removes', async () => {
    const u = 'http://localhost/api/streak-pauses'
    const base = { zone: 'UTC', dayStartHour: 0 }
    const ok = await pauses.POST(
      new Request(u, ownerInit(send('POST', { ...base, startDate: day(2), endDate: day(4) }))),
    )
    expect(ok.status).toBe(200)
    const { id } = (await ok.json()) as { id: number }
    const overlap = await pauses.POST(
      new Request(u, ownerInit(send('POST', { ...base, startDate: day(3), endDate: day(5) }))),
    )
    expect(overlap.status).toBe(422)
    expect(((await overlap.json()) as { error: string }).error).toBe('overlaps')
    const past = await pauses.POST(
      new Request(u, ownerInit(send('POST', { ...base, startDate: day(-3), endDate: day(-2) }))),
    )
    expect(((await past.json()) as { error: string }).error).toBe('starts-in-past')
    const badZone = await pauses.POST(
      new Request(
        u,
        ownerInit(send('POST', { ...base, zone: 'Mars/Base', startDate: day(9), endDate: day(9) })),
      ),
    )
    expect(badZone.status).toBe(400)
    const del = await pauses.DELETE(new Request(`${u}?id=${id}`, ownerInit({ method: 'DELETE' })))
    expect(((await del.json()) as { pauses: unknown[] }).pauses).toHaveLength(0)
  })
})

describe('calendar feeds', () => {
  it('stores a valid feed without ever returning the address, refuses bad ones', async () => {
    const u = 'http://localhost/api/calendar-feeds'
    const bad = await feeds.POST(
      new Request(u, ownerInit(send('POST', { name: 'x', url: 'http://192.168.1.5/a.ics' }))),
    )
    expect(bad.status).toBe(422)
    const ok = await feeds.POST(
      new Request(
        u,
        ownerInit(
          send('POST', { name: 'Uni', url: 'https://example.com/c/tok3nsecret.ics?key=zzz' }),
        ),
      ),
    )
    const text = await ok.text()
    expect(ok.status).toBe(200)
    expect(text).not.toContain('zzz')
    const list = JSON.parse(text) as { feeds: { id: string; enabled: boolean }[] }
    const id = list.feeds[0]!.id
    const off = await feeds.PATCH(new Request(u, ownerInit(send('PATCH', { id, enabled: false }))))
    expect(((await off.json()) as { feeds: { enabled: boolean }[] }).feeds[0]!.enabled).toBe(false)
    const del = await feeds.DELETE(new Request(`${u}?id=${id}`, ownerInit({ method: 'DELETE' })))
    expect(((await del.json()) as { feeds: unknown[] }).feeds).toHaveLength(0)
  })
})
