/** Safe feed fetching and the refresh handler, with no real network. */
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest'
import { MAX_FEED_BYTES } from '@learning-hub/core'
import { fetchFeedText } from '@/server/feed-fetch'
import { setPinnedFetch } from '@/server/bounded-fetch'
import { ownerHeaders } from './helpers/principal'

const Req = (u: string | URL, init: RequestInit = {}) =>
  new Request(u, {
    ...init,
    headers: { ...ownerHeaders(), ...(init.headers as Record<string, string> | undefined) },
  })

process.env.LEARNING_HUB_DB = join(mkdtempSync(join(tmpdir(), 'lh-feed-')), 'api.db')

const ICS =
  'BEGIN:VCALENDAR\r\nBEGIN:VEVENT\r\nUID:a\r\nSUMMARY:Exam\r\nDTSTART:20261201T090000Z\r\nBEGIN:VALARM\r\nEND:VALARM\r\nEND:VEVENT\r\nEND:VCALENDAR\r\n'
const ok = (body: string) => new Response(body, { status: 200 })

describe('fetchFeedText', () => {
  it('reads a feed and rewrites webcal to https', async () => {
    const f = vi.fn(async () => ok(ICS))
    const r = await fetchFeedText('webcal://example.com/a.ics', f as unknown as typeof fetch)
    expect(r.ok && r.text).toContain('BEGIN:VCALENDAR')
    expect((f.mock.calls as unknown as string[][])[0]![0]).toBe('https://example.com/a.ics')
  })
  it('refuses private hosts, including after a redirect', async () => {
    const never = vi.fn()
    expect(
      await fetchFeedText('https://127.0.0.1/a.ics', never as unknown as typeof fetch),
    ).toEqual({ ok: false, error: 'private-host' })
    expect(never).not.toHaveBeenCalled()
    const f = vi.fn(
      async () =>
        new Response(null, { status: 302, headers: { location: 'https://192.168.1.5/x' } }),
    )
    expect(await fetchFeedText('https://example.com/a.ics', f as unknown as typeof fetch)).toEqual({
      ok: false,
      error: 'private-host',
    })
  })
  it('caps redirects, reports http errors and cuts oversized bodies', async () => {
    const loop = vi.fn(
      async () =>
        new Response(null, { status: 301, headers: { location: 'https://example.com/b' } }),
    )
    expect(await fetchFeedText('https://example.com/a', loop as unknown as typeof fetch)).toEqual({
      ok: false,
      error: 'too-many-redirects',
    })
    expect(
      await fetchFeedText(
        'https://example.com/a',
        (async () => new Response('x', { status: 404 })) as unknown as typeof fetch,
      ),
    ).toEqual({ ok: false, error: 'http-404' })
    const big = await fetchFeedText('https://example.com/a', (async () =>
      ok('a'.repeat(MAX_FEED_BYTES + 5000))) as unknown as typeof fetch)
    expect(big).toEqual({ ok: false, error: 'too-large' })
    expect(
      await fetchFeedText('https://example.com/a', (async () => {
        throw new Error('x')
      }) as unknown as typeof fetch),
    ).toEqual({ ok: false, error: 'network' })
  })
})

describe('refresh handler', () => {
  let feeds: typeof import('@/server/handlers/calendar-feeds/route')
  let refresh: typeof import('@/server/handlers/calendar-feeds/refresh/route')
  beforeAll(async () => {
    feeds = await import('@/server/handlers/calendar-feeds/route')
    refresh = await import('@/server/handlers/calendar-feeds/refresh/route')
  })
  const post = (url: string, body: unknown) =>
    Req(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
    })

  it('records a failure with a code, never the address, and 404s unknown ids', async () => {
    const add = await feeds.POST(
      post('http://l/api/calendar-feeds', {
        name: 'Uni',
        url: 'https://feed.invalid/secret-token.ics',
      }),
    )
    const { feeds: list } = (await add.json()) as { feeds: Array<{ id: string }> }
    const id = list[0]!.id
    setPinnedFetch(async () => new Response('x', { status: 500 }))
    const res = await refresh.POST(post('http://l/api/calendar-feeds/refresh', { id }))
    const body = (await res.json()) as {
      ok: boolean
      error: string
      feeds: Array<{ failCount: number }>
    }
    expect(body.ok).toBe(false)
    expect(body.error).toBe('http-500')
    expect(body.feeds[0]!.failCount).toBe(1)
    expect(JSON.stringify(body)).not.toContain('secret-token')
    expect(
      (await refresh.POST(post('http://l/api/calendar-feeds/refresh', { id: 'nope' }))).status,
    ).toBe(404)
  })
  it('records success, reports counts and unsupported features', async () => {
    const list = (await (await feeds.GET(Req('http://l/api/calendar-feeds'))).json()) as {
      feeds: Array<{ id: string }>
    }
    setPinnedFetch(async () => ok(ICS))
    const res = await refresh.POST(
      post('http://l/api/calendar-feeds/refresh', { id: list.feeds[0]!.id }),
    )
    const body = (await res.json()) as {
      ok: boolean
      report: { events: number; unsupported: Array<{ feature: string }> }
      feeds: Array<{ failCount: number; lastOkAt: string | null }>
    }
    expect(body.ok).toBe(true)
    expect(body.report.events).toBe(1)
    expect(body.report.unsupported.map((u) => u.feature)).toContain('alarm')
    expect(body.feeds[0]!.failCount).toBe(0)
    expect(body.feeds[0]!.lastOkAt).not.toBeNull()
    setPinnedFetch(async () => ok('<html>no</html>'))
    const bad = (await (
      await refresh.POST(post('http://l/api/calendar-feeds/refresh', { id: list.feeds[0]!.id }))
    ).json()) as { error: string }
    expect(bad.error).toBe('not-a-calendar')
  })
})

afterAll(() => setPinnedFetch(null))
