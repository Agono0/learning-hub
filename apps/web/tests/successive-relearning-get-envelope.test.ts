/**
 * #3779: the GET handler is inside `withRoute`, so a thrown plan error answers in the shared
 * `{ error }` envelope and the call is written to the route timings.
 */
import { beforeEach, describe, expect, it, vi } from 'vitest'

import { clearRouteTimings, routeTimings } from '../src/server/route-timing'
import { OwnerRequest as Request } from './helpers/principal'

vi.mock('@learning-hub/core/successive-relearning', async (importOriginal) => {
  const real = await importOriginal<typeof import('@learning-hub/core/successive-relearning')>()
  return {
    ...real,
    computeQueueState: (...args: Parameters<typeof real.computeQueueState>) => {
      if (globalThis.__srThrow) throw new Error('plan build failed')
      return real.computeQueueState(...args)
    },
  }
})

declare global {
  // eslint-disable-next-line no-var
  var __srThrow: boolean | undefined
}

beforeEach(() => {
  globalThis.__srThrow = false
  clearRouteTimings()
})

describe('GET /api/practice/successive-relearning error envelope', () => {
  it('answers a thrown plan error with a JSON body and no message echo, and records the timing', async () => {
    const { GET } = await import('../src/server/handlers/practice/successive-relearning/route')
    globalThis.__srThrow = true
    const res = await GET(new Request('http://localhost/api/practice/successive-relearning'))
    expect(res.status).toBe(500)
    const body = (await res.json()) as { error?: string }
    expect(body.error).toBe('Internal error')
    // Failures are always kept; the path is scrubbed to a pattern by the recorder.
    expect(routeTimings()).toHaveLength(1)
    expect(routeTimings()[0]).toMatchObject({ method: 'GET', status: 500 })
  })

  it('still returns the plan on the happy path', async () => {
    const { GET } = await import('../src/server/handlers/practice/successive-relearning/route')
    const res = await GET(new Request('http://localhost/api/practice/successive-relearning'))
    expect(res.status).toBe(200)
    expect(((await res.json()) as { ok?: boolean }).ok).toBe(true)
    // A fast success is not kept by the recorder, so nothing is logged for it.
    expect(routeTimings()).toHaveLength(0)
  })
})
