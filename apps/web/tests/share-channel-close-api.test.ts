/**
 * The close path over HTTP (spec 10.109): a closed channel answers the join
 * flow with an honest page instead of an error, and closing a channel this
 * instance does not host is refused rather than invented.
 */
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { afterEach, beforeAll, describe, expect, it } from 'vitest'
import { ownerHeaders } from './helpers/principal'

process.env.LEARNING_HUB_DB = join(mkdtempSync(join(tmpdir(), 'lh-sc-close-')), 'a.db')

type Handler = { POST: (req: Request) => Promise<Response> }
let route: Handler
let setPinnedFetch: typeof import('@/server/bounded-fetch').setPinnedFetch

beforeAll(async () => {
  route = await import('../src/server/handlers/share-channels/route')
  ;({ setPinnedFetch } = await import('@/server/bounded-fetch'))
})
afterEach(() => {
  setPinnedFetch(null)
})

function post(body: Record<string, unknown>): Promise<Response> {
  return route.POST(
    new Request('http://localhost/api/share-channels', {
      method: 'POST',
      headers: { 'content-type': 'application/json', ...ownerHeaders() },
      body: JSON.stringify(body),
    }),
  )
}

describe('a closed channel through the join flow', () => {
  it('answers honestly instead of as a failure', async () => {
    setPinnedFetch(async () => new Response('{"closed":true}', { status: 410 }))
    const res = await post({
      action: 'fetch-manifest',
      hostBaseUrl: 'https://hub.example.com',
      channelId: 'chan-closed',
    })
    expect(res.status).toBe(200)
    const body = (await res.json()) as { closed?: boolean; message?: string; manifest?: unknown }
    expect(body.closed).toBe(true)
    expect(body.message).toBe('This deck is no longer shared.')
    expect(body.manifest).toBeNull()
  })
})

describe('closing over HTTP', () => {
  it('refuses a channel this instance does not host', async () => {
    const res = await post({ action: 'host-close', channelId: 'never-hosted' })
    expect(res.status).toBe(409)
    const body = (await res.json()) as { ok: boolean; error?: string }
    expect(body.ok).toBe(false)
    expect(body.error).toContain('not hosted here')
  })
})

describe('the audience line before a close (spec 10.109 WDN-002)', () => {
  const SUB = 'cccccccccccccccccccccccccccccccc'

  it('counts a subscriber the host served, and reports it as a number', async () => {
    const created = await post({
      action: 'create',
      channelId: 'chan-audience',
      type: 'deck',
      title: 'Audience Deck',
      authorHandle: 'heron',
      visibility: 'link',
      items: [{ id: 'i1', content: { front: 'Q', back: 'A' } }],
      changelog: 'Initial publication',
    })
    const manifest = ((await created.json()) as { manifest: unknown }).manifest
    const hostedRes = await post({ action: 'host', manifest })
    expect(hostedRes.ok).toBe(true)

    const before = await post({ action: 'host-close-preview', channelId: 'chan-audience' })
    expect(((await before.json()) as { subscriberCount: number }).subscriberCount).toBe(0)

    const manifestRoute = await import('../src/server/handlers/share-channels/manifest-route')
    const served = manifestRoute.GET(
      new Request('http://localhost/share/channels/chan-audience/manifest', {
        headers: { 'x-lh-subscriber': SUB },
      }),
      'chan-audience',
    )
    expect(served.status).toBe(200)

    const after = await post({ action: 'host-close-preview', channelId: 'chan-audience' })
    const body = (await after.json()) as { ok: boolean; subscriberCount: number; asOf: string }
    expect(body.ok).toBe(true)
    expect(body.subscriberCount).toBe(1)
    expect(typeof body.asOf).toBe('string')
  })
})
