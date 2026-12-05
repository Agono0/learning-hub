/**
 * The deletion log's CSV export (HIS-073, rule 4) fetches the bytes and saves them, so a failed
 * export is reported on the page instead of replacing it. `window.location.assign` used to send
 * the tab to the export URL, which on a failure swapped the page for the server's JSON error body
 * and lost the search with nothing said.
 */
import { afterEach, describe, expect, it, vi } from 'vitest'
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'

const state = vi.hoisted(() => ({ download: async (): Promise<string | null> => '' }))

vi.mock('@/lib/transport', () => ({
  apiGet: vi.fn(async () => ({ ok: true, deletions: [] })),
  apiDownload: vi.fn((path: string, name: string) => {
    void path
    void name
    return state.download()
  }),
}))

import DeletionLogPage from '../../app/settings/deletions/page'

function show() {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } })
  return render(
    <QueryClientProvider client={client}>
      <DeletionLogPage />
    </QueryClientProvider>,
  )
}

describe('DeletionLogPage export', () => {
  afterEach(() => {
    cleanup()
    vi.restoreAllMocks()
  })

  it('downloads the CSV through apiDownload', async () => {
    const calls: [string, string][] = []
    state.download = async () => {
      calls.push(['called', 'once'])
      return ''
    }
    show()
    fireEvent.click(screen.getByRole('button', { name: /Export CSV/i }))
    await waitFor(() => expect(calls.length).toBe(1))
  })

  it('reports a failed export on the page', async () => {
    state.download = async () => {
      throw new Error('500')
    }
    show()
    fireEvent.click(screen.getByRole('button', { name: /Export CSV/i }))
    expect(await screen.findByText('The export did not download')).toBeTruthy()
  })
})
