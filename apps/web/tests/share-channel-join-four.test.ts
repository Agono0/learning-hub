import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { beforeAll, beforeEach, describe, expect, it, vi } from 'vitest'
import { createChannel } from '@learning-hub/core/share-channels'
import { resetPublicLimits } from '@/server/public-limits'
import { ownerHeaders } from './helpers/principal'

const calls: string[] = []
let responder: (url: string) => Response = () => new Response('{}', { status: 404 })
vi.mock('@/server/bounded-fetch', async (orig) => ({
  ...(await orig<typeof import('@/server/bounded-fetch')>()),
  outboundFetch: async (input: string | URL) => {
    const u = String(input)
    calls.push(u)
    return responder(u)
  },
}))
import { POST } from '@/server/handlers/share-channels/route'

process.env.LEARNING_HUB_DB = join(mkdtempSync(join(tmpdir(), 'join4-')), 'db.sqlite')
beforeAll(async () => {
  const dbm = await import('@learning-hub/db')
  await dbm.initDb({ path: process.env.LEARNING_HUB_DB })
})
beforeEach(() => {
  calls.length = 0
  resetPublicLimits()
})
const manifest = () =>
  JSON.stringify(
    createChannel({
      channelId: 'chan-1',
      type: 'deck',
      title: 'T',
      authorHandle: 'tester',
      visibility: 'link',
      items: [{ id: 'i1', content: { front: 'Q', back: 'A' } }],
      now: '2026-01-01T00:00:00Z',
    }),
  )
const post = (hostBaseUrl: string) =>
  POST(
    new Request('http://localhost/api/share-channels', {
      method: 'POST',
      headers: { ...ownerHeaders(), 'content-type': 'application/json', host: 'localhost:3000' },
      body: JSON.stringify({ action: 'fetch-manifest', hostBaseUrl, channelId: 'chan-1' }),
    }),
  )
const ok = () =>
  new Response(manifest(), { status: 200, headers: { 'content-type': 'application/json' } })

describe('four join cases through the real route', () => {
  it('1 legitimate host passes', async () => {
    responder = ok
    const res = await post('https://install-a.example.org')
    expect(res.status).toBe(200)
    expect((await res.json()).manifest.channelId).toBe('chan-1')
    expect(calls).toHaveLength(1)
    expect(calls[0]).toContain('https://install-a.example.org/')
  })
  it('2 an external public host passes (the residual)', async () => {
    responder = ok
    const res = await post('https://some-other-install.example.net:8443')
    expect(res.status).toBe(200)
    expect(calls[0]).toContain('https://some-other-install.example.net:8443/')
  })
  it('3 a private address is refused and never fetched', async () => {
    responder = ok
    for (const h of [
      'http://10.0.0.5',
      'https://192.168.1.10',
      'https://169.254.169.254',
      'http://127.0.0.1:3000',
      'https://db.internal',
    ]) {
      const res = await post(h)
      expect(res.status, h).toBe(502)
      expect((await res.json()).code, h).toBe('host-refused')
    }
    expect(calls).toEqual([])
  })
  it('4 a redirect to a refused host is refused and not followed', async () => {
    for (const target of [
      'http://169.254.169.254/latest/meta-data/',
      'https://10.0.0.5/x',
      'http://127.0.0.1:3000/x',
      'https://other.example.com/x',
    ]) {
      calls.length = 0
      responder = () => new Response(null, { status: 302, headers: { location: target } })
      const res = await post('https://install-a.example.org')
      expect(res.status, target).toBe(502)
      expect((await res.json()).code, target).toBe('host-refused')
      expect(calls, target).toHaveLength(1)
    }
  })
})
