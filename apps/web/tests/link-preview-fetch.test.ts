/**
 * The server's preview fetch: no cookies or credentials, redirects reported rather than followed, the
 * body capped by bytes actually read rather than by a content-length a chunked response does not send,
 * and a host that does not answer treated as a link with no preview.
 */
import { afterEach, describe, expect, it, vi } from 'vitest'
import { serverPreviewFetcher } from '../src/server/social/link-preview'

const request = {
  url: 'https://example.com/page',
  headers: { accept: 'text/html' },
  redirect: 'manual' as const,
  maxRedirectHops: 3,
}

afterEach(() => {
  vi.unstubAllGlobals()
})

describe('serverPreviewFetcher', () => {
  it('asks for no cookies, no referrer and no redirect following', async () => {
    const seen: RequestInit[] = []
    vi.stubGlobal('fetch', async (_url: string, init: RequestInit) => {
      seen.push(init)
      return new Response('<title>Fine</title>', { status: 200 })
    })
    await serverPreviewFetcher(request)
    expect(seen[0]).toMatchObject({
      redirect: 'manual',
      credentials: 'omit',
      referrerPolicy: 'no-referrer',
    })
  })

  it('caps the body at the bytes it actually reads, not at a declared length', async () => {
    const chunk = new Uint8Array(64_000).fill(65)
    const stream = new ReadableStream<Uint8Array>({
      start(controller) {
        for (let n = 0; n < 20; n += 1) controller.enqueue(chunk)
        controller.close()
      },
    })
    vi.stubGlobal(
      'fetch',
      async () => new Response(stream, { status: 200, headers: { 'content-type': 'text/html' } }),
    )
    const result = await serverPreviewFetcher(request)
    expect(result.status).toBe(200)
    expect((result.body ?? '').length).toBeLessThanOrEqual(200_000)
    expect((result.body ?? '').length).toBeGreaterThan(190_000)
  })

  it('reports a redirect with its location and reads no body', async () => {
    vi.stubGlobal(
      'fetch',
      async () =>
        new Response(null, { status: 302, headers: { location: 'https://elsewhere.example/' } }),
    )
    const result = await serverPreviewFetcher(request)
    expect(result).toMatchObject({ status: 302, location: 'https://elsewhere.example/' })
    expect(result.body).toBeUndefined()
  })

  it('treats a host that throws as no preview rather than a failed message', async () => {
    vi.stubGlobal('fetch', async () => {
      throw new Error('ECONNREFUSED')
    })
    const result = await serverPreviewFetcher(request)
    expect(result.status).toBe(0)
  })
})
