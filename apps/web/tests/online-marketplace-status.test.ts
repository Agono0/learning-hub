/**
 * /api/online/status and what the library does with it (MKT-207).
 *
 * The flag is the worker's; this device keeps the last answer for five minutes, stops asking after
 * two failed calls, and the library degrades to what it already has instead of failing. Installed
 * items keep working either way.
 */
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'

process.env.LEARNING_HUB_DB = join(mkdtempSync(join(tmpdir(), 'lh-status-')), 's.db')

vi.mock('@/lib/auth', async (orig) => (await import('./helpers/owner-auth')).ownerAuth(orig))

const remoteFetch = vi.fn()
vi.mock('@/server/net', async (orig) => ({
  ...(await orig<Record<string, unknown>>()),
  remoteFetch: (...args: unknown[]) => remoteFetch(...args),
}))

let status: { GET: (r: Request) => Promise<Response>; POST: (r: Request) => Promise<Response> }
let library: { GET: (r: Request) => Promise<Response>; POST: (r: Request) => Promise<Response> }
let store: typeof import('../src/server/online-status')

const get = (url: string) => new Request(`http://localhost${url}`)

interface StatusAnswer {
  ok: boolean
  enabled: boolean
  reason: string | null
  httpStatus: number
  stopAsking: boolean
  installedItemsWork: boolean
}

beforeEach(async () => {
  store = await import('../src/server/online-status')
  store.forgetStatus()
  remoteFetch.mockReset()
  status = await import('../src/server/handlers/online/status/route')
  library = await import('../src/server/handlers/online/library/route')
})

describe('status', () => {
  it('reports the marketplace open when the worker says so, and caches it', async () => {
    remoteFetch.mockResolvedValueOnce({
      ok: true,
      json: async () => ({ enabled: true, reason: null, changedBy: 'admin', changedAt: 1 }),
    })
    const first = (await (await status.GET(get('/api/online/status'))).json()) as StatusAnswer
    expect(first.enabled).toBe(true)
    expect(first.httpStatus).toBe(200)
    expect(first.installedItemsWork).toBe(true)

    // A second read inside the window does not ask again.
    await status.GET(get('/api/online/status'))
    expect(remoteFetch).toHaveBeenCalledTimes(1)
  })

  it('carries the reason the marketplace was closed for', async () => {
    remoteFetch.mockResolvedValueOnce({
      ok: true,
      json: async () => ({
        enabled: false,
        reason: 'maintenance',
        changedBy: 'admin',
        changedAt: 2,
      }),
    })
    const json = (await (await status.GET(get('/api/online/status'))).json()) as StatusAnswer
    expect(json.enabled).toBe(false)
    expect(json.reason).toBe('maintenance')
    expect(json.httpStatus).toBe(503)
  })

  it('stops asking after two failed calls', async () => {
    remoteFetch.mockRejectedValue(new Error('offline'))
    await status.GET(get('/api/online/status'))
    const second = (await (
      await status.GET(get('/api/online/status?refresh=1'))
    ).json()) as StatusAnswer
    expect(second.stopAsking).toBe(true)
    expect(second.installedItemsWork).toBe(true)
  })

  it('forgets the cached answer when asked to recheck', async () => {
    remoteFetch.mockResolvedValueOnce({
      ok: true,
      json: async () => ({ enabled: false, reason: 'incident', changedBy: 'a', changedAt: 3 }),
    })
    await status.GET(get('/api/online/status'))
    await status.POST(
      new Request('http://localhost/api/online/status', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ action: 'recheck' }),
      }),
    )
    expect(store.cachedStatus()).toBeNull()
  })
})

describe('the library while the marketplace is closed', () => {
  it('answers from what it already has instead of failing', async () => {
    store.recordFlag({ enabled: false, reason: 'maintenance', changedBy: 'admin', changedAt: 4 })
    const res = await library.GET(get('/api/online/library'))
    const json = (await res.json()) as { ok: boolean; offlineFallback: boolean; reason: string }
    expect(res.status).toBe(200)
    expect(json.ok).toBe(true)
    expect(json.offlineFallback).toBe(true)
    expect(json.reason).toBe('maintenance')
    // The worker was never called: a closed market is not a slow one.
    expect(remoteFetch).not.toHaveBeenCalled()
  })

  it('refuses a publish with a reason and keeps the payload for later', async () => {
    store.recordFlag({ enabled: false, reason: 'incident', changedBy: 'admin', changedAt: 5 })
    const res = await library.POST(
      new Request('http://localhost/api/online/library', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({
          type: 'deck',
          title: 'Held publish',
          tags: [],
          shareString: 'LH1_held',
          license: 'CC0',
          timestamp: Date.now(),
          nonce: crypto.randomUUID(),
        }),
      }),
    )
    expect(res.status).toBe(503)
    const json = (await res.json()) as { code: string; error: string }
    expect(json.code).toBe('marketplace_closed')
    expect(json.error).toContain('ready to publish when it is back')
  })
})
