/**
 * A fresh browser sat on a spinner that could never end.
 *
 * Pages live inside a workspace, and the id comes from the URL or device storage. With neither,
 * every pages surface returned early from its load effect, so `loaded` never flipped: the designer
 * drew "Loading blocks…" forever, and the same confusion made an empty list and a missing
 * workspace look like one thing. A missing workspace is an ordinary condition, not a failure, and
 * it wants a way to pick one.
 */
import React from 'react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { en as failureWhat } from '@learning-hub/core/i18n/catalogs/lanes/failure-what'
import { en as editorLane } from '@learning-hub/core/i18n/catalogs/lanes/l1-editor-databases'

const transport = vi.hoisted(() => ({ apiGet: vi.fn(), apiSend: vi.fn() }))
vi.mock('@/lib/transport', async (importOriginal) => {
  const actual = await importOriginal<typeof import('@/lib/transport')>()
  return {
    ...actual,
    apiGet: (path: string, params?: Record<string, unknown>) => transport.apiGet(path, params),
    apiSend: (path: string, ...rest: unknown[]) => transport.apiSend(path, ...rest),
  }
})
vi.mock('next/navigation', () => ({
  useSearchParams: () => new URLSearchParams(''),
  useRouter: () => ({ push: vi.fn(), replace: vi.fn(), prefetch: vi.fn() }),
  usePathname: () => '/pages/designer',
}))
vi.mock('@/lib/useGsapReveal', () => ({ useGsapReveal: () => ({ current: null }) }))

import { PageDesigner } from '@/components/pages/designer/PageDesigner'

function mount() {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } })
  return render(
    <QueryClientProvider client={client}>
      <PageDesigner />
    </QueryClientProvider>,
  )
}

beforeEach(() => {
  window.localStorage.clear()
  window.history.replaceState({}, '', '/pages/designer')
  transport.apiSend.mockResolvedValue({})
})

afterEach(() => {
  cleanup()
  vi.clearAllMocks()
})

describe('a browser with no workspace chosen', () => {
  it('stops saying it is loading and says no workspace is chosen', async () => {
    transport.apiGet.mockResolvedValue({ workspaces: [{ id: 'ws-1', name: 'Study' }] })
    mount()

    await screen.findByTestId('pages-no-workspace')
    expect(screen.getByText(editorLane['pages.workspace.none'])).toBeTruthy()
    expect(screen.queryByText(editorLane['blocks.loading'])).toBeNull()
  })

  it('offers the workspaces it found, and opens the one chosen', async () => {
    transport.apiGet.mockResolvedValue({ workspaces: [{ id: 'ws-1', name: 'Study' }] })
    mount()

    const select = await screen.findByTestId('pages-workspace-select')
    expect(select.textContent).toContain('Study')
    fireEvent.click(screen.getByText(editorLane['pages.workspace.open']))
    await waitFor(() => expect(window.localStorage.getItem('pages-active-workspace')).toBe('ws-1'))
  })

  it('says there is no workspace yet rather than loading forever', async () => {
    transport.apiGet.mockResolvedValue({ workspaces: [] })
    mount()

    await screen.findByTestId('pages-no-workspace')
    expect(screen.getByText(editorLane['pages.workspace.noneYet'])).toBeTruthy()
    expect(screen.queryByText(editorLane['blocks.loading'])).toBeNull()
  })

  it('reports a workspace list that could not be read, which is a different thing', async () => {
    transport.apiGet.mockImplementation((path: string) =>
      String(path) === '/api/workspaces'
        ? Promise.reject(new Error('Request failed (500)'))
        : Promise.resolve({}),
    )
    mount()

    const failure = await screen.findByTestId('localized-load-failure')
    expect(failure.textContent).toContain(failureWhat['failure.what.workspaces'])
  })
})
