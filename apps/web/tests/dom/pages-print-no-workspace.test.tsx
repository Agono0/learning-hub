/**
 * The print page said there was nothing to print when no workspace had been chosen.
 *
 * With no workspace id both load effects return early, so `loaded` stayed empty and the page drew
 * `a3.pages.printNothing` - a confident sentence about the person's pages, made when the surface
 * had never read them. A blank screen makes people ask; a wrong sentence makes them believe it.
 */
import React from 'react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { cleanup, render, screen } from '@testing-library/react'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { en as pagesLane } from '@learning-hub/core/i18n/catalogs/lanes/a3-pages-workspace'
import { en as editorDatabasesLane } from '@learning-hub/core/i18n/catalogs/lanes/l1-editor-databases'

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
  usePathname: () => '/pages/print',
}))

import { PrintView } from '@/components/pages/PrintView'

function mount() {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } })
  return render(
    <QueryClientProvider client={client}>
      <PrintView />
    </QueryClientProvider>,
  )
}

beforeEach(() => {
  window.localStorage.clear()
  window.history.replaceState({}, '', '/pages/print')
  transport.apiGet.mockResolvedValue({ workspaces: [{ id: 'ws-1', name: 'Study' }] })
})

afterEach(() => {
  cleanup()
  vi.clearAllMocks()
})

describe('the print page with no workspace chosen', () => {
  it('asks for a workspace instead of saying there is nothing to print', async () => {
    mount()
    const gate = await screen.findByTestId('pages-no-workspace')
    expect(gate.textContent).toContain(editorDatabasesLane['pages.workspace.none'])
    expect(screen.queryByText(pagesLane['a3.pages.printNothing'])).toBeNull()
  })
})
