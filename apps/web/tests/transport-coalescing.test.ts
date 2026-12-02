import { afterEach, describe, expect, it, vi } from 'vitest'
import { apiGet, inFlightReadCount } from '@/lib/transport'

/**
 * Three components asking for the same list on the same tick should cost one request.
 * These pin that sharing, and the case where it must not happen: a caller that wants to
 * cancel owns its own request.
 */
const realFetch = globalThis.fetch

afterEach(() => {
  globalThis.fetch = realFetch
  vi.restoreAllMocks()
})

function jsonResponse(body: unknown): Response {
  return new Response(JSON.stringify(body), {
    status: 200,
    headers: { 'content-type': 'application/json' },
  })
}

describe('read coalescing', () => {
  it('shares one request between concurrent identical reads', async () => {
    let calls = 0
    globalThis.fetch = (() => {
      calls++
      return new Promise<Response>((resolve) =>
        setTimeout(() => resolve(jsonResponse({ n: 7 })), 10),
      )
    }) as typeof fetch

    const [a, b, c] = await Promise.all([
      apiGet<{ n: number }>('/api/decks'),
      apiGet<{ n: number }>('/api/decks'),
      apiGet<{ n: number }>('/api/decks'),
    ])
    expect(calls).toBe(1)
    expect(a).toEqual({ n: 7 })
    expect(b).toEqual({ n: 7 })
    expect(c).toEqual({ n: 7 })
  })

  it('does not share between different paths', async () => {
    let calls = 0
    globalThis.fetch = (() => {
      calls++
      return Promise.resolve(jsonResponse({ ok: true }))
    }) as typeof fetch
    await Promise.all([apiGet('/api/a'), apiGet('/api/b')])
    expect(calls).toBe(2)
  })

  it('a caller with its own signal gets its own request', async () => {
    let calls = 0
    globalThis.fetch = (() => {
      calls++
      return new Promise<Response>((resolve) =>
        setTimeout(() => resolve(jsonResponse({ ok: 1 })), 5),
      )
    }) as typeof fetch

    const controller = new AbortController()
    await Promise.all([
      apiGet('/api/same', undefined, { signal: controller.signal }),
      apiGet('/api/same'),
    ])
    expect(calls).toBe(2)
  })

  it('the shared entry is released once it settles', async () => {
    globalThis.fetch = (() => Promise.resolve(jsonResponse({ ok: true }))) as typeof fetch
    await apiGet('/api/once')
    await Promise.resolve()
    expect(inFlightReadCount()).toBe(0)
  })

  it('a failed shared read is not cached as a result', async () => {
    let calls = 0
    globalThis.fetch = (() => {
      calls++
      return calls === 1
        ? Promise.reject(new TypeError('Failed to fetch'))
        : Promise.resolve(jsonResponse({ ok: true }))
    }) as typeof fetch

    await expect(apiGet('/api/flaky')).rejects.toThrow()
    await expect(apiGet('/api/flaky')).resolves.toEqual({ ok: true })
    expect(calls).toBe(2)
  })
})
