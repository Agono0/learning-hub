/**
 * A counter-stats read that failed is not a workspace with no counters (#2854).
 *
 * The section returned null for three different things at once: the day key not read yet, a read
 * that failed, and a read that answered with no counters. The last one is a deliberate silence -
 * the counters section above already says what a counter is - but the failure was silence too, so
 * a person whose read broke saw a stats section that simply was not there, with no way to ask
 * again. The guard separates the three: a failure says so and offers the retry, an empty answer
 * still draws nothing.
 */
import React from 'react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { cleanup, render, screen, waitFor } from '@testing-library/react'

vi.mock('@/components/tasks/CounterStatsPanel', () => ({
  CounterStatsPanel: ({ counters }: { counters: { id: number }[] }) => (
    <div data-testid="counter-stats">{counters.length} counters</div>
  ),
}))

import { CounterStatsSection } from '@/components/tasks/CounterStatsSection'

let fail = false
let counters: unknown[] = []

beforeEach(() => {
  fail = false
  counters = []
  vi.stubGlobal(
    'fetch',
    vi.fn(async (input: RequestInfo | URL) => {
      const path = String(input)
      if (fail) {
        return new Response(JSON.stringify({ error: 'boom' }), {
          status: 500,
          headers: { 'content-type': 'application/json' },
        })
      }
      const body = path.includes('?all=1')
        ? { counters }
        : { counter: counters[0] ?? null, logs: [] }
      return new Response(JSON.stringify(body), {
        status: 200,
        headers: { 'content-type': 'application/json' },
      })
    }),
  )
})

afterEach(() => {
  cleanup()
  vi.unstubAllGlobals()
})

function mount() {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } })
  return render(
    <QueryClientProvider client={client}>
      <CounterStatsSection today="2026-12-07" />
    </QueryClientProvider>,
  )
}

describe('CounterStatsSection', () => {
  it('says the read failed instead of drawing nothing', async () => {
    fail = true
    mount()
    await screen.findByTestId('localized-load-failure')
  })

  it('draws nothing when the read answered with no counters', async () => {
    const { container } = mount()
    await waitFor(() => expect(fetch).toHaveBeenCalled())
    await new Promise((r) => setTimeout(r, 30))
    expect(container.querySelector('[data-testid="localized-load-failure"]')).toBeNull()
    expect(screen.queryByTestId('counter-stats')).toBeNull()
  })

  it('draws the panel when the read answered with counters', async () => {
    counters = [{ id: 3, archived: false }]
    mount()
    await screen.findByTestId('counter-stats')
    expect(screen.getByText('1 counters')).toBeTruthy()
  })
})
