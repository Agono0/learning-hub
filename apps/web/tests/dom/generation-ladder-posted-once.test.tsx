/**
 * /games generation ladder: a POST that is a pure function of its key is asked for once.
 *
 * The ladder comes from POST /api/cognitive/generation with the concept, the explanation and the
 * tier. The route writes nothing - it parses the body and calls createGenerationLadder - so the
 * answer for a given key cannot change, and every extra POST is a round trip for a value that is
 * already in hand. This test is the guard on that: one POST on mount, and none from a reconnect or
 * a remount past the app's five-second staleTime.
 *
 * It renders under the app's own QUERY_DEFAULTS, so it measures the policy the app actually runs
 * rather than a looser one written for the test.
 */
import React from 'react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { act, cleanup, render } from '@testing-library/react'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { QUERY_DEFAULTS } from '@/lib/query-policy'

const posts: string[] = []

vi.mock('@/lib/transport', async (importOriginal) => {
  const actual = await importOriginal<Record<string, unknown>>()
  return {
    ...actual,
    apiGet: () => Promise.resolve({ decks: [] }),
    apiSend: (path: string, method: string, body?: unknown) => {
      posts.push(`${method} ${path} ${JSON.stringify(body ?? {})}`)
      return Promise.resolve({ ok: true })
    },
  }
})

vi.mock('@/ui', async (importOriginal) => {
  const actual = await importOriginal<Record<string, unknown>>()
  return { ...actual, useToast: () => ({ toast: () => {} }) }
})

;(globalThis as unknown as { React: typeof React }).React = React

const client = () => new QueryClient({ defaultOptions: { queries: { ...QUERY_DEFAULTS } } })

const mount = (qc: QueryClient) => {
  const view = render(
    <QueryClientProvider client={qc}>
      <GenerationLadderSection />
    </QueryClientProvider>,
  )
  return view
}

import { GenerationLadderSection } from '../../app/games/page'

beforeEach(() => {
  posts.length = 0
  vi.useFakeTimers()
})
afterEach(() => {
  cleanup()
  vi.useRealTimers()
})

const flush = async (ms: number) => {
  await act(async () => {
    await vi.advanceTimersByTimeAsync(ms)
  })
}

describe('the generation ladder read', () => {
  it('posts once, and not again on a reconnect or a remount', async () => {
    const qc = client()
    const view = mount(qc)
    await flush(50)
    expect(posts.length).toBe(1)
    expect(posts[0]).toContain('POST /api/cognitive/generation')

    // Past the app's staleTime, then the two things that used to cost another POST.
    await flush(6_000)
    act(() => {
      window.dispatchEvent(new Event('online'))
    })
    await flush(50)
    view.unmount()
    mount(qc)
    await flush(50)

    expect(posts.length).toBe(1)
  })
})
