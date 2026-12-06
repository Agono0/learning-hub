/**
 * Destination policy on the web share paths. JoinFlow's `h` parameter and a
 * stored subscription's host are both user input, so every outbound request
 * must pass the channel transport's host policy and then the pinned fetch.
 * Nothing here may reach the network: the stub records every call, and these
 * cases must leave it empty.
 */
import { type Body } from './helpers/json'
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest'
import { createChannel } from '@learning-hub/core/share-channels/engine'
import { ownerHeaders } from './helpers/principal'

process.env.LEARNING_HUB_DB = join(mkdtempSync(join(tmpdir(), 'lh-sc-guard-')), 'a.db')

type Handler = { POST: (req: Request) => Promise<Response> }
let route: Handler
let setPinnedFetch: typeof import('@/server/bounded-fetch').setPinnedFetch
let calls: string[] = []

async function post(body: unknown): Promise<{ status: number; json: Body }> {
  const res = await route.POST(
    new Request('http://localhost/api/share-channels', {
      method: 'POST',
      headers: { 'content-type': 'application/json', ...ownerHeaders() },
      body: JSON.stringify(body),
    }),
  )
  return { status: res.status, json: await res.json() }
}

function manifest() {
  return createChannel({
    channelId: 'ch-guard',
    type: 'deck',
    title: 'Guard',
    authorHandle: 'tester',
    visibility: 'link',
    items: [{ id: 'i1', content: { front: 'Q', back: 'A' } }],
    now: '2026-01-01T00:00:00Z',
  })
}

beforeAll(async () => {
  route = await import('../src/server/handlers/share-channels/route')
  ;({ setPinnedFetch } = await import('@/server/bounded-fetch'))
})

beforeEach(() => {
  vi.stubEnv('LH_SHARE_ALLOW_HTTP_LOOPBACK', '')
  calls = []
  setPinnedFetch(async (url) => {
    calls.push(String(url))
    return new Response(JSON.stringify(manifest()), {
      status: 200,
      headers: { 'content-type': 'application/json', ...ownerHeaders() },
    })
  })
})

afterEach(() => {
  setPinnedFetch(null)
  vi.unstubAllEnvs()
})

describe('host policy on the web share paths', () => {
  it.each([
    ['plain http to a public host', 'http://hub.example'],
    ['a loopback address', 'https://127.0.0.1'],
    ['a loopback name', 'https://localhost:8443'],
    ['a private address', 'https://192.168.1.10'],
    ['credentials in the URL', 'https://user:pass@hub.example'],
    ['a single-label host', 'https://intranet'],
  ])('fetch-manifest refuses %s without fetching', async (_label, hostBaseUrl) => {
    const res = await post({ action: 'fetch-manifest', hostBaseUrl, channelId: 'ch-guard' })
    expect(res.status).toBe(502)
    expect(res.json.code).toBe('host-refused')
    expect(calls).toEqual([])
  })

  it('sync refuses a stored host that fails the policy, and records it', async () => {
    const joined = await post({
      action: 'subscribe',
      manifest: manifest(),
      hostBaseUrl: 'https://hub.example',
    })
    expect(joined.status).toBe(200)

    // A host recorded earlier (or rewritten in the database) must not become a
    // way to reach the local network on the next sync.
    const target = (await post({ action: 'subscriptions' })).json.subscriptions[0]
    expect(target.channelId).toBe('ch-guard')
    const synced = await post({
      action: 'sync',
      channelId: 'ch-guard',
      hostBaseUrl: 'https://10.1.2.3',
    })
    expect(synced.status).toBe(502)
    expect(synced.json.record).toMatchObject({ outcome: 'failed', errorCode: 'host-refused' })
    expect(calls).toEqual([])
  })

  it('allows a public https host through to the pinned fetch', async () => {
    const res = await post({
      action: 'fetch-manifest',
      hostBaseUrl: 'https://hub.example',
      channelId: 'ch-guard',
    })
    expect(res.status).toBe(200)
    expect(res.json.manifest.channelId).toBe('ch-guard')
    expect(calls).toEqual(['https://hub.example/share/channels/ch-guard/manifest'])
  })

  it('fails closed on a Node server with no pinned fetch registered', async () => {
    setPinnedFetch(null)
    const res = await post({
      action: 'fetch-manifest',
      hostBaseUrl: 'https://hub.example',
      channelId: 'ch-guard',
    })
    // No fallback to the global fetch: the request never leaves the process.
    expect(res.status).toBe(502)
    expect(res.json.code).toBe('network')
    expect(calls).toEqual([])
  })
})

describe('loopback gate cannot be controlled by a request', () => {
  it('ignores a request body opt-in with the operator flag unset', async () => {
    const res = await post({
      action: 'fetch-manifest',
      hostBaseUrl: 'http://127.0.0.1',
      channelId: 'ch-guard',
      allowHttpLoopback: true,
    })
    expect(res.status).toBe(502)
    expect(res.json.code).toBe('host-refused')
    expect(calls).toEqual([])
  })
  it('refuses in production even with the operator flag set', async () => {
    vi.stubEnv('LH_SHARE_ALLOW_HTTP_LOOPBACK', '1')
    vi.stubEnv('NODE_ENV', 'production')
    const res = await post({
      action: 'fetch-manifest',
      hostBaseUrl: 'http://127.0.0.1',
      channelId: 'ch-guard',
    })
    expect(res.status).toBe(502)
    expect(res.json.code).toBe('host-refused')
    expect(calls).toEqual([])
  })
})

describe('template publish visibility confirmation', () => {
  it('refuses widening to link without confirmation, then accepts explicit confirmation', async () => {
    const db = await import('@learning-hub/db')
    const draft = createChannel({
      channelId: 'template-confirm',
      type: 'template',
      title: 'Confirm',
      authorHandle: 'owner',
      visibility: 'invite',
      items: [{ id: 'node1', content: { text: 'sample' } }],
      now: '2026-01-01T00:00:00Z',
    })
    expect(db.hostChannel(draft).ok).toBe(true)
    const body = {
      action: 'host-publish',
      channelId: draft.channelId,
      items: [{ id: 'node1', content: { text: 'updated' } }],
      changelog: 'updated',
      visibility: 'link',
    }
    const denied = await post(body)
    expect(denied.status).toBe(409)
    expect(db.getHostedChannel(draft.channelId)?.visibility).toBe('invite')
    const allowed = await post({ ...body, linkConfirmed: true })
    expect(allowed.status).toBe(200)
    expect(db.getHostedChannel(draft.channelId)?.visibility).toBe('link')
  })
})
