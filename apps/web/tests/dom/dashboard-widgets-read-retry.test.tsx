/**
 * Three dashboard widgets that told the reader to "try again" and gave them nothing to press.
 *
 * `ActivityTimelineWidget`, `InsightsWidget` and `PrototypeExemplarWidget` each drew a danger
 * Callout on a failed read - "Couldn't load your activity. Try again." - with no retry in it. The
 * words were right and the way to act on them was missing, so the only route back was a reload.
 * They draw the shared notice now, which carries the retry for that one read.
 *
 * The widgets are not exported one by one; they come out of `useDashboardWidgets()`, so the harness
 * renders the registry's own component for an id rather than a copy of it. Each case counts the
 * read by path, because the dashboard fires several.
 *
 * This mounts the real widgets against a stubbed transport; no browser and no Arabic render were run.
 */
import React from 'react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { en as dashEn } from '@learning-hub/core/i18n/catalogs/lanes/l3-designer-settings'

const h = vi.hoisted(() => ({ apiGet: vi.fn() }))

vi.mock('@/lib/transport', () => ({
  apiGet: h.apiGet,
  apiSend: vi.fn(async () => ({ ok: true })),
}))

import { useDashboardWidgets } from '@/components/dashboard/widgets'

/** Renders the registry's own component for an id - the same one the dashboard paints. */
function Widget({ id }: { id: string }) {
  const { widgets } = useDashboardWidgets()
  const def = widgets.find((w) => w.id === id)
  if (!def) return <p>no widget {id}</p>
  const Component = def.component as React.ComponentType<Record<string, never>>
  return <Component />
}

function mount(id: string) {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } })
  return render(
    <QueryClientProvider client={client}>
      <Widget id={id} />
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

describe('dashboard widgets that failed to read', () => {
  it('the activity timeline names your activity and retries that read', async () => {
    mount('timeline')
    const notice = await screen.findByTestId('localized-load-failure')
    expect(notice.textContent).toContain(dashEn['dash.timeline.what']!)
    expect(reads('/api/timeline?days=7')).toBe(1)
    fireEvent.click(within(notice).getByRole('button'))
    await waitFor(() => expect(reads('/api/timeline?days=7')).toBe(2))
  })

  it('the insights widget names your insights and retries that read', async () => {
    mount('insights')
    const notice = await screen.findByTestId('localized-load-failure')
    expect(notice.textContent).toContain(dashEn['dash.insights.what']!)
    expect(reads('/api/insights')).toBe(1)
    fireEvent.click(within(notice).getByRole('button'))
    await waitFor(() => expect(reads('/api/insights')).toBe(2))
  })

  it('the exemplar widget names your categorization history and retries that read', async () => {
    mount('prototype-exemplar')
    const notice = await screen.findByTestId('localized-load-failure')
    expect(notice.textContent).toContain(dashEn['dash.cat.what']!)
    expect(reads('/api/prototype-exemplar')).toBe(1)
    fireEvent.click(within(notice).getByRole('button'))
    await waitFor(() => expect(reads('/api/prototype-exemplar')).toBe(2))
  })
})
