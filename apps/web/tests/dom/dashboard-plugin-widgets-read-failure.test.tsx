/**
 * The plugin-widget read must reach the page, not die in the hook.
 *
 * `useDashboardWidgets` merged the plugin-contributions answer into the widget list and dropped the
 * query's error on the floor, so a failed read drew a dashboard with fewer tiles and nothing saying
 * why - which reads as "you have no plugins". The hook hands the failure out now, the page draws the
 * shared notice with a retry, and the built-in widgets are still there.
 *
 * This mounts the real hook against a stubbed transport; no browser and no Arabic render were run.
 */
import React from 'react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'

const h = vi.hoisted(() => ({ apiGet: vi.fn() }))

vi.mock('@/lib/transport', () => ({
  apiGet: h.apiGet,
  apiSend: vi.fn(async () => ({ ok: true })),
}))

import { useDashboardWidgets } from '@/components/dashboard/widgets'

function Harness() {
  const { widgets, contribFailed, refetchContrib } = useDashboardWidgets()
  return (
    <div>
      <span data-testid="failed">{contribFailed ? 'failed' : 'ok'}</span>
      <span data-testid="count">{widgets.length}</span>
      <button type="button" onClick={() => refetchContrib()}>
        retry
      </button>
    </div>
  )
}

function mount() {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } })
  return render(
    <QueryClientProvider client={client}>
      <Harness />
    </QueryClientProvider>,
  )
}

const reads = (path: string) => h.apiGet.mock.calls.filter(([p]) => p === path).length

beforeEach(() => {
  h.apiGet.mockReset()
  h.apiGet.mockRejectedValue(new Error('offline'))
})

afterEach(() => {
  cleanup()
})

describe('the dashboard when the plugin-widget read failed', () => {
  it('reports the failure, keeps the built-in widgets and retries that one read', async () => {
    mount()
    await waitFor(() => {
      expect(screen.getByTestId('failed').textContent).toBe('failed')
    })
    expect(Number(screen.getByTestId('count').textContent)).toBeGreaterThan(0)

    const before = reads('/api/plugins/contributions')
    fireEvent.click(screen.getByText('retry'))
    await waitFor(() => {
      expect(reads('/api/plugins/contributions')).toBeGreaterThan(before)
    })
  })
})
