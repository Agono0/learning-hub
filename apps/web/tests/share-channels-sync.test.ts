/**
 * Creator updates reaching a subscriber: the web handler fetches the hosted
 * manifest through the pinned outbound fetch, merges the new version into the
 * stored copy, and records the sync.
 */
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { beforeAll, describe, expect, it } from 'vitest'
import { createChannel, publishUpdate, type ChannelManifest } from '@learning-hub/core'
import { ownerHeaders } from './helpers/principal'

const Req = (u: string | URL, init: RequestInit = {}) =>
  new Request(u, {
    ...init,
    headers: { ...ownerHeaders(), ...(init.headers as Record<string, string> | undefined) },
  })

process.env.LEARNING_HUB_DB = join(mkdtempSync(join(tmpdir(), 'lh-sc-sync-')), 'a.db')

type Handler = { POST: (req: Request) => Promise<Response> }
let route: Handler
let setPinnedFetch: typeof import('@/server/bounded-fetch').setPinnedFetch

async function post(body: unknown): Promise<{ status: number; json: any }> {
  const res = await route.POST(
    Req('http://localhost/api/share-channels', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify(body),
    }),
  )
  return { status: res.status, json: await res.json() }
}

function v1(): ChannelManifest {
  return createChannel({
    channelId: 'ch-sync',
    type: 'deck',
    title: 'Sync Deck',
    authorHandle: 'tester',
    visibility: 'link',
    items: [{ id: 'i1', content: { front: 'Q1', back: 'A1' } }],
    now: '2026-01-01T00:00:00Z',
  })
}

beforeAll(async () => {
  route = await import('../src/server/handlers/share-channels/route')
  ;({ setPinnedFetch } = await import('@/server/bounded-fetch'))
})

describe('channel sync', () => {
  it('pulls the new version from the host and records the sync', async () => {
    const base = v1()
    await post({ action: 'subscribe', manifest: base, hostBaseUrl: 'https://hub.example' })

    const v2 = publishUpdate(
      base,
      [
        { id: 'i1', content: { front: 'Q1', back: 'A1' } },
        { id: 'i2', content: { front: 'Q2', back: 'A2' } },
      ],
      'Added a card',
      '2026-01-02T00:00:00Z',
    )

    const seen: string[] = []
    setPinnedFetch(async (url) => {
      seen.push(String(url))
      return new Response(JSON.stringify(v2), {
        status: 200,
        headers: { 'content-type': 'application/json' },
      })
    })

    const synced = await post({ action: 'sync', channelId: 'ch-sync' })
    expect(synced.status).toBe(200)
    expect(synced.json.record.outcome).toBe('updated')
    expect(synced.json.record.toVersion).toBe(2)
    expect(seen[0]).toContain('/share/channels/ch-sync/manifest')

    const roster = await post({ action: 'subscriptions' })
    expect(roster.json.subscriptions[0]).toMatchObject({ channelId: 'ch-sync', localVersion: 2 })

    const records = await post({ action: 'sync-records', channelId: 'ch-sync' })
    expect(records.json.records[0].outcome).toBe('updated')
  })

  it('records a failed sync when the host has no such channel', async () => {
    const base = v1()
    await post({ action: 'unsubscribe', channelId: 'ch-sync' })
    await post({
      action: 'subscribe',
      manifest: createChannel({
        channelId: 'ch-gone',
        type: 'deck',
        title: 'Gone',
        authorHandle: 'tester',
        visibility: 'link',
        items: [{ id: 'i1', content: { front: 'Q', back: 'A' } }],
        now: '2026-01-01T00:00:00Z',
      }),
      hostBaseUrl: 'https://hub.example',
    })
    setPinnedFetch(async () => new Response('{}', { status: 404 }))
    const synced = await post({ action: 'sync', channelId: 'ch-gone' })
    expect(synced.status).toBe(502)
    expect(synced.json.record.outcome).toBe('failed')
    expect(synced.json.record.errorCode).toBe('not-found')
    void base
  })
})
