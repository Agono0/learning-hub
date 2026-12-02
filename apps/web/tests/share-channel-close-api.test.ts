/**
 * The close path over HTTP (spec 10.109): a closed channel answers the join
 * flow with an honest page instead of an error, and closing a channel this
 * instance does not host is refused rather than invented.
 */
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { afterEach, beforeAll, describe, expect, it } from 'vitest'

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
      headers: { 'content-type': 'application/json' },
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
