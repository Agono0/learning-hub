/**
 * The canvas drew a working editor over data it had never read.
 *
 * `PageCanvas` returns early from both load effects when there is no workspace id, and it had no
 * render guard of its own, so a fresh browser saw a full canvas with no pages and no blocks - the
 * same picture as a workspace that really has none. A missing workspace is its own state.
 */
import React from 'react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { cleanup, render, screen } from '@testing-library/react'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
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
  usePathname: () => '/pages/canvas',
}))

import { PageCanvas } from '@/components/pages/PageCanvas'

beforeEach(() => {
  window.localStorage.clear()
  window.history.replaceState({}, '', '/pages/canvas')
  transport.apiGet.mockResolvedValue({ workspaces: [{ id: 'ws-1', name: 'Study' }] })
})

afterEach(() => {
  cleanup()
  vi.clearAllMocks()
})

function mount() {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } })
  return render(
    <QueryClientProvider client={client}>
      <PageCanvas />
    </QueryClientProvider>,
  )
}

describe('the canvas with no workspace chosen', () => {
  it('asks for a workspace instead of drawing an empty canvas', async () => {
    mount()
    const gate = await screen.findByTestId('pages-no-workspace')
    expect(gate.textContent).toContain(editorLane['pages.workspace.none'])
    expect(screen.getByTestId('pages-workspace-select')).toBeTruthy()
  })

  it('does not ask the pages endpoint for a workspace it does not have', async () => {
    mount()
    await screen.findByTestId('pages-no-workspace')
    const asked = transport.apiGet.mock.calls.map((call) => String(call[0]))
    expect(asked.some((path) => path.startsWith('pages'))).toBe(false)
  })
})
