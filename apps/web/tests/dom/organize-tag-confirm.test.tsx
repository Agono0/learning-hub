/**
 * Tag rename and remove on /inbox/organize ask first (spec 17.07 CST-003).
 *
 * The page used to apply a rename or a remove the moment the button was pressed. Now it says how
 * many captures the change touches, nothing is sent until confirm, and a tag on more than a
 * hundred captures needs its name typed first.
 */
import React from 'react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'

const apiGet = vi.fn(async (path: string) => {
  if (path.startsWith('/api/capture/organize/tags'))
    return {
      tags: [
        { tag: 'big', count: 150 },
        { tag: 'small', count: 3 },
      ],
    }
  if (path.startsWith('/api/capture/organize/items')) return { items: [] }
  if (path.startsWith('/api/capture/organize/merges')) return { merges: [] }
  if (path.startsWith('/api/capture/organize/folders')) return { root: [], unfiled: 0 }
  if (path.startsWith('/api/capture/organize/stale')) return { days: 14, items: [] }
  if (path.startsWith('/api/capture/organize/archive')) return { archived: [] }
  return {}
})
const apiSend = vi.fn(async () => ({ ok: true, affected: 3, writes: [] }))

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

const tagCalls = () =>
  apiSend.mock.calls.filter((call) => String((call as unknown[])[0]).endsWith('/organize/tags'))

describe('organize → tag change confirmation', () => {
  afterEach(() => {
    cleanup()
    apiSend.mockClear()
  })

  it('shows the count first and sends nothing until confirm', async () => {
    renderPage()
    await screen.findByText(/#small/)
    fireEvent.change(screen.getByLabelText('Tag'), { target: { value: 'small' } })
    fireEvent.click(screen.getByText('Remove'))
    expect(screen.getByText('Take #small off 3 captures? No capture is deleted.')).toBeTruthy()
    expect(tagCalls()).toHaveLength(0)
    fireEvent.click(screen.getByText('Confirm'))
    await waitFor(() => expect(tagCalls()).toHaveLength(1))
  })

  it('asks for the tag name to be typed above a hundred captures', async () => {
    renderPage()
    await screen.findByText(/#big/)
    fireEvent.change(screen.getByLabelText('Tag'), { target: { value: 'big' } })
    fireEvent.click(screen.getByText('Remove'))
    const confirm = screen.getByText('Confirm') as HTMLButtonElement
    expect(confirm.disabled).toBe(true)
    fireEvent.change(screen.getByLabelText('Type big to confirm'), { target: { value: 'big' } })
    expect(confirm.disabled).toBe(false)
    fireEvent.click(confirm)
    await waitFor(() => expect(tagCalls()).toHaveLength(1))
  })

  it('cancel sends nothing', async () => {
    renderPage()
    await screen.findByText(/#small/)
    fireEvent.change(screen.getByLabelText('Tag'), { target: { value: 'small' } })
    fireEvent.click(screen.getByText('Remove'))
    fireEvent.click(screen.getByText('Cancel'))
    expect(tagCalls()).toHaveLength(0)
    expect(screen.queryByText('Confirm')).toBeNull()
  })
})
