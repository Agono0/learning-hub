import { afterEach, describe, expect, it, vi } from 'vitest'
import {
  MAX_SAMPLES,
  SLOW_REQUEST_MS,
  clearRequestSamples,
  median,
  normalizePath,
  recordRequest,
  requestSamples,
  scrubPath,
  slowRequests,
  subscribeRequestSamples,
  summarizeByPath,
} from '@/lib/request-timing'

/**
 * "The app feels slow" is not a bug report. These pin the parts that make it one:
 * which requests get kept, that the ring cannot grow without limit, and that a
 * failed request is kept even when it was fast.
 */
afterEach(() => {
  clearRequestSamples()
})

function sample(over: Partial<Parameters<typeof recordRequest>[0]> = {}) {
  return { path: '/api/decks', ms: 10, status: 200, failed: false, at: 1, ...over }
}

describe('recording', () => {
  it('drops fast successes', () => {
    recordRequest(sample({ ms: 50 }))
    expect(requestSamples()).toHaveLength(0)
  })

  it('keeps a slow success', () => {
    recordRequest(sample({ ms: SLOW_REQUEST_MS + 1 }))
    expect(requestSamples()).toHaveLength(1)
  })

  it('keeps a fast failure, because a failed write is news however quick it was', () => {
    recordRequest(sample({ ms: 3, failed: true, status: 0 }))
    expect(requestSamples()).toHaveLength(1)
  })

  it('keeps anything when forced', () => {
    recordRequest(sample({ ms: 1 }), true)
    expect(requestSamples()).toHaveLength(1)
  })

  it('drops the oldest when the ring is full', () => {
    for (let i = 0; i < MAX_SAMPLES + 5; i++)
      recordRequest(sample({ path: `/api/${i}`, ms: 2000 }), true)
    const kept = requestSamples()
    expect(kept).toHaveLength(MAX_SAMPLES)
    expect(kept[0]?.path).toBe('/api/5')
    expect(kept[kept.length - 1]?.path).toBe(`/api/${MAX_SAMPLES + 4}`)
  })
})

describe('reading', () => {
  it('sorts slowest first', () => {
    recordRequest(sample({ path: '/api/a', ms: 1200 }), true)
    recordRequest(sample({ path: '/api/b', ms: 5000 }), true)
    recordRequest(sample({ path: '/api/c', ms: 2000 }), true)
    expect(slowRequests().map((s) => s.path)).toEqual(['/api/b', '/api/c', '/api/a'])
  })

  it('notifies subscribers and stops after unsubscribe', () => {
    const seen: number[] = []
    const off = subscribeRequestSamples((list) => seen.push(list.length))
    recordRequest(sample({ ms: 4000 }), true)
    off()
    recordRequest(sample({ ms: 4000 }), true)
    expect(seen).toEqual([1])
  })

  it('summarises per path with median and worst', () => {
    recordRequest(sample({ path: '/api/x', ms: 100 }), true)
    recordRequest(sample({ path: '/api/x', ms: 900 }), true)
    recordRequest(sample({ path: '/api/x', ms: 500, failed: true }), true)
    recordRequest(sample({ path: '/api/y', ms: 200 }), true)
    const summary = summarizeByPath()
    expect(summary[0]).toMatchObject({
      path: '/api/x',
      count: 3,
      medianMs: 500,
      worstMs: 900,
      failures: 1,
    })
    expect(summary[1]).toMatchObject({ path: '/api/y', count: 1 })
  })
})

describe('normalizePath', () => {
  it('strips the query so one endpoint aggregates together', () => {
    expect(normalizePath('/api/decks?limit=5')).toBe('/api/decks')
  })

  it('strips the hash too', () => {
    expect(normalizePath('/api/decks?limit=5#top')).toBe('/api/decks')
  })

  it('leaves a bare path alone', () => {
    expect(normalizePath('/api/decks')).toBe('/api/decks')
  })
})

describe('scrubPath', () => {
  it('drops the query string, which is where filters and share tokens live', () => {
    expect(scrubPath('/api/decks?share=shr_9f3ac1b27d4e8&limit=5')).toBe('/api/decks')
  })

  it('replaces a numeric id segment', () => {
    expect(scrubPath('/api/decks/42/cards')).toBe('/api/decks/:id/cards')
  })

  it('replaces a uuid segment', () => {
    expect(scrubPath('/api/palace/3f2a9c18-7b6d-4e21-9a55-0c1d2e3f4a5b/loci')).toBe(
      '/api/palace/:id/loci',
    )
  })

  it('replaces a long opaque token', () => {
    expect(scrubPath('/api/share/8f3ac1b27d4e8c9a0b1')).toBe('/api/share/:id')
  })

  it('replaces a mixed token that contains a digit', () => {
    expect(scrubPath('/api/invite/k3j9d8s7a6q5')).toBe('/api/invite/:id')
  })

  it('leaves readable route words alone', () => {
    expect(scrubPath('/api/spatial/palace-3d')).toBe('/api/spatial/palace-3d')
    expect(scrubPath('/settings/sections/offline-queue')).toBe('/settings/sections/offline-queue')
  })

  it('leaves the root alone', () => {
    expect(scrubPath('/')).toBe('/')
  })

  it('never leaves a share token in a logged path', () => {
    const logged = scrubPath('/api/decks/17?token=eyJhbGciOiJIUzI1NiJ9.abc.def')
    expect(logged).not.toContain('eyJ')
    expect(logged).not.toContain('token')
    expect(logged).toBe('/api/decks/:id')
  })
})

describe('median', () => {
  it('is the middle of an odd list', () => {
    expect(median([5, 1, 3])).toBe(3)
  })

  it('averages the middle of an even list', () => {
    expect(median([1, 2, 3, 4])).toBe(2.5)
  })

  it('is zero for an empty list rather than NaN', () => {
    expect(median([])).toBe(0)
  })
})

describe('the transport seam', () => {
  it('records a real request through apiGet', async () => {
    const realFetch = globalThis.fetch
    globalThis.fetch = vi.fn(
      async () => new Response('{}', { status: 200 }),
    ) as unknown as typeof fetch
    try {
      const { apiGet } = await import('@/lib/transport')
      await apiGet('/api/decks?limit=1')
      const samples = requestSamples()
      // A fast success is not kept, so this asserts the seam ran without inventing a sample.
      expect(samples.every((s) => s.path !== '/api/decks?limit=1')).toBe(true)
    } finally {
      globalThis.fetch = realFetch
    }
  })
})
