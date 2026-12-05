/**
 * A bulk write needs something to write.
 *
 * The Apply button used to be enabled as soon as one capture was selected. Pressing it with all
 * three fields empty (add tags, remove tags, course) sent a change with no content and then
 * reported "0 changed", which reads as a broken button rather than as nothing asked for. It now
 * requires one of the three, the same rule the folder control beside it already had.
 *
 * Nothing here types user copy: the fields and the button are found by test id, and the capture is
 * selected by role, so the test survives a copy change and does not trip check-copy-literals.
 */
import React from 'react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { en as readingEn } from '@learning-hub/core/i18n/catalogs/lanes/s5-rv5y-reading'

const apiGet = vi.fn(async (path: string) => {
  if (path.startsWith('/api/capture/organize/items'))
    return {
      items: [
        {
          id: 1,
          text: 'a capture',
          sourceTitle: null,
          sourceUrl: null,
          tags: [],
          createdAt: '2026-01-01T00:00:00.000Z',
          course: null,
          folder: null,
          state: readingEn['s5rv5y.hl.stateNew'],
          archivedAt: null,
        },
      ],
    }
  if (path.startsWith('/api/capture/organize/merges')) return { merges: [] }
  if (path.startsWith('/api/capture/organize/tags')) return { tags: [] }
  if (path.startsWith('/api/capture/organize/folders')) return { root: [], unfiled: 0 }
  if (path.startsWith('/api/capture/organize/stale')) return { days: 14, items: [] }
  if (path.startsWith('/api/capture/organize/archive')) return { archived: [] }
  return {}
})
const apiSend = vi.fn(async () => ({ ok: true, changed: 1, writes: [] }))

vi.mock('../../src/lib/transport', () => ({
  apiGet: (...args: unknown[]) => apiGet(...(args as [string])),
  apiSend: (...args: unknown[]) => apiSend(...(args as [])),
}))
;(globalThis as unknown as { React: typeof React }).React = React

import OrganizePage from '../../app/inbox/organize/page'

function renderPage() {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } })
  return render(
    <QueryClientProvider client={client}>
      <OrganizePage />
    </QueryClientProvider>,
  )
}

const bulkCalls = () =>
  apiSend.mock.calls.filter((call) => String((call as unknown[])[0]).endsWith('/organize/bulk'))

describe('organize → bulk write', () => {
  afterEach(() => {
    cleanup()
    apiSend.mockClear()
  })

  it('stays disabled until one of the three fields has something in it', async () => {
    renderPage()
    const [capture] = await screen.findAllByRole('checkbox')
    fireEvent.click(capture)

    const apply = screen.getByTestId('bulk-apply') as HTMLButtonElement
    expect(apply.disabled).toBe(true)

    fireEvent.change(screen.getByTestId('bulk-add-tags'), { target: { value: 'focus' } })
    expect((screen.getByTestId('bulk-apply') as HTMLButtonElement).disabled).toBe(false)
  })

  it('sends the change once it is allowed', async () => {
    renderPage()
    const [capture] = await screen.findAllByRole('checkbox')
    fireEvent.click(capture)
    fireEvent.change(screen.getByTestId('bulk-remove-tags'), { target: { value: 'stale' } })
    fireEvent.click(screen.getByTestId('bulk-apply'))

    await waitFor(() => expect(bulkCalls()).toHaveLength(1))
    expect(bulkCalls()[0][2]).toMatchObject({ ids: [1], removeTags: ['stale'] })
  })
})
