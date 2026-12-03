import { afterEach, describe, expect, it, vi } from 'vitest'
import {
  apiDownload,
  apiGet,
  apiSend,
  apiUpload,
  isTimeoutError,
  DEFAULT_REQUEST_TIMEOUT_MS,
} from '@/lib/transport'

/**
 * A request with no deadline is a screen with no end state. These pin the three
 * outcomes the transport has to keep apart: an answer, a deadline, and the caller
 * cancelling.
 */
const realFetch = globalThis.fetch

afterEach(() => {
  globalThis.fetch = realFetch
  vi.restoreAllMocks()
})

function jsonResponse(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { 'content-type': 'application/json' },
  })
}

describe('transport deadlines', () => {
  it('a request that never answers fails with a timeout error, not a hang', async () => {
    globalThis.fetch = ((_url: string, init?: RequestInit) =>
      new Promise((_resolve, reject) => {
        init?.signal?.addEventListener('abort', () => reject(init.signal?.reason))
      })) as typeof fetch

    const started = Date.now()
    const err = await apiGet('/api/slow', undefined, { timeoutMs: 25 }).catch((e) => e)
    expect(Date.now() - started).toBeLessThan(2_000)
    expect(isTimeoutError(err)).toBe(true)
    expect((err as Error).message).toContain('timed out')
  })

  it('a caller abort stays an AbortError, so it is not reported as a failure', async () => {
    globalThis.fetch = ((_url: string, init?: RequestInit) =>
      new Promise((_resolve, reject) => {
        init?.signal?.addEventListener('abort', () => reject(init.signal?.reason))
      })) as typeof fetch

    const controller = new AbortController()
    const pending = apiGet('/api/slow', undefined, {
      signal: controller.signal,
      timeoutMs: 10_000,
    }).catch((e) => e)
    controller.abort()
    const err = await pending
    expect(isTimeoutError(err)).toBe(false)
    expect((err as Error).name).toBe('AbortError')
  })

  it('an answer still parses through the wrapper', async () => {
    globalThis.fetch = (() => Promise.resolve(jsonResponse({ ok: true, n: 2 }))) as typeof fetch
    await expect(apiGet<{ ok: boolean; n: number }>('/api/fast')).resolves.toEqual({
      ok: true,
      n: 2,
    })
  })

  it('a write carries the same deadline and parses its answer', async () => {
    let seenSignal: AbortSignal | null | undefined
    globalThis.fetch = ((_url: string, init?: RequestInit) => {
      seenSignal = init?.signal
      return Promise.resolve(jsonResponse({ saved: true }))
    }) as typeof fetch

    await expect(apiSend<{ saved: boolean }>('/api/thing', 'POST', { a: 1 })).resolves.toEqual({
      saved: true,
    })
    expect(seenSignal).toBeInstanceOf(AbortSignal)
  })

  it('the default deadline is a real number of milliseconds, not zero', () => {
    expect(DEFAULT_REQUEST_TIMEOUT_MS).toBeGreaterThanOrEqual(5_000)
    expect(Number.isFinite(DEFAULT_REQUEST_TIMEOUT_MS)).toBe(true)
  })
})

describe('transfers have a deadline too', () => {
  const stall = () =>
    vi.fn(
      (_url: string, init: { signal?: AbortSignal }) =>
        new Promise((_resolve, reject) => {
          init.signal?.addEventListener('abort', () =>
            reject(new DOMException('Aborted', 'AbortError')),
          )
        }),
    ) as never

  it('a stalled upload fails with the timeout code instead of hanging', async () => {
    globalThis.fetch = stall()
    const form = new FormData()
    form.set('file', 'x')
    const err = await apiUpload('/api/upload', form, { timeoutMs: 5 }).catch((e: unknown) => e)
    expect(isTimeoutError(err)).toBe(true)
  })

  it('a stalled download fails with the timeout code instead of hanging', async () => {
    globalThis.fetch = stall()
    const err = await apiDownload('/api/backup', 'backup.json', { timeoutMs: 5 }).catch(
      (e: unknown) => e,
    )
    expect(isTimeoutError(err)).toBe(true)
  })
})

describe('the progress upload', () => {
  it('sets a deadline on the XHR and reports it as a timeout, not as a network error', async () => {
    class FakeXhr {
      static last: FakeXhr | null = null
      timeout = 0
      status = 0
      responseText = ''
      upload = { onprogress: null as unknown }
      onerror: null | (() => void) = null
      ontimeout: null | (() => void) = null
      onabort: null | (() => void) = null
      onload: null | (() => void) = null
      open() {}
      setRequestHeader() {}
      send() {
        // The server never answers; the deadline is what ends this.
        setTimeout(() => this.ontimeout?.(), 0)
      }
      constructor() {
        FakeXhr.last = this
      }
    }
    const realXhr = (globalThis as { XMLHttpRequest?: unknown }).XMLHttpRequest
    ;(globalThis as { XMLHttpRequest?: unknown }).XMLHttpRequest = FakeXhr
    try {
      const { apiSendWithProgress } = await import('@/lib/transport')
      const err = await apiSendWithProgress('/api/upload', { a: 1 }, () => {}, {
        timeoutMs: 1234,
      }).catch((e: unknown) => e)
      expect(isTimeoutError(err)).toBe(true)
      expect(FakeXhr.last?.timeout).toBe(1234)
    } finally {
      ;(globalThis as { XMLHttpRequest?: unknown }).XMLHttpRequest = realXhr
    }
  })
})
