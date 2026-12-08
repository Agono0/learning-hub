/**
 * "Nothing archived." is a statement about the person's captures.
 *
 * The section drew it from `archived.length === 0`, which is also what a failed
 * `/api/capture/organize/archive` leaves behind, and what the list holds before the read answers at
 * all. A failed read therefore reported an archive the person does have as empty.
 */
import React from 'react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { cleanup, render, screen } from '@testing-library/react'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { en as failureWhat } from '@learning-hub/core/i18n/catalogs/lanes/failure-what'
import { en as inboxLane } from '@learning-hub/core/i18n/catalogs/lanes/cap-capture-organize'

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
  usePathname: () => '/inbox/organize',
}))

import OrganizePage from '../../app/inbox/organize/page'

const EMPTY: Record<string, unknown> = {
  '/api/capture/organize/items': { items: [] },
  '/api/capture/organize/archive': { archived: [] },
  '/api/capture/organize/folders': { folders: [] },
  '/api/capture/organize/tags': { tags: [] },
  '/api/capture/organize/merges': { merges: [] },
  '/api/capture/organize/links': { links: [] },
}

function mount() {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } })
  return render(
    <QueryClientProvider client={client}>
      <OrganizePage />
    </QueryClientProvider>,
  )
}

beforeEach(() => {
  transport.apiGet.mockImplementation((path: string) => {
    const key = String(path).split('?')[0]
    if (key === '/api/capture/organize/archive')
      return Promise.reject(new Error('Request failed (500)'))
    return Promise.resolve(EMPTY[key] ?? {})
  })
})

afterEach(() => {
  cleanup()
  vi.clearAllMocks()
})

describe('the archive section', () => {
  it('says the archive could not be read instead of drawing it empty', async () => {
    mount()
    const failure = await screen.findByTestId('localized-load-failure')
    expect(failure.textContent).toContain(failureWhat['failure.what.archive'])
    expect(screen.queryByText(inboxLane['caporg.archivedEmpty'])).toBeNull()
  })

  it('names its own retry, because the stale section can fail at the same time', async () => {
    mount()
    const failure = await screen.findByTestId('localized-load-failure')
    expect(failure.textContent).toContain(inboxLane['caporg.retryArchived'])
  })
})
