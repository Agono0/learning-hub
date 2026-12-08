/**
 * `/capture/share`: the share sheet and the page's outbox panel read one store (CAP-1, CRL-005).
 *
 * A share saved while the capture request fails stays on the device. The sheet used to close itself
 * and say "Saved. Open the inbox" the moment the row was enqueued, while the page's "Waiting to
 * send" panel - a second reader of the same store, which took its snapshot when it mounted - still
 * said "Nothing is waiting". The store is the truth: the row is queued, both surfaces say so, and
 * neither of them claims the inbox.
 */
import React from 'react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { act, cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react'

const apiGet = vi.fn(async (_path: string) => ({ decks: [] }) as Record<string, unknown>)
const apiSend = vi.fn(async (_path: string, _method: string, _body?: unknown) => ({ ok: true }))

vi.mock('../../src/lib/transport', async (importOriginal) => {
  const actual = await importOriginal<typeof import('../../src/lib/transport')>()
  return {
    ...actual,
    apiGet: (...args: unknown[]) => apiGet(...(args as [string])),
    apiSend: (...args: unknown[]) => apiSend(...(args as [string, string, unknown])),
  }
})

import CaptureSharePage from '../../app/capture/share/page'

const SHARED = 'Mitochondria make ATP through oxidative phosphorylation.'

function panelTitled(title: string): HTMLElement {
  return screen.getByText(title, { selector: 'h2' }).closest('section') as HTMLElement
}

describe('/capture/share - the sheet and the outbox panel agree', () => {
  beforeEach(() => {
    ;(globalThis as unknown as { React: unknown }).React = React
    cleanup()
    window.localStorage.clear()
    window.history.replaceState({}, '', `/capture/share?text=${encodeURIComponent(SHARED)}`)
    apiGet.mockClear()
    apiSend.mockClear()
    // The capture request fails the way a dead network fails, so the row stays on the device.
    apiSend.mockImplementation(async () => {
      throw new TypeError('Failed to fetch')
    })
    Object.defineProperty(window, 'indexedDB', { configurable: true, value: undefined })
  })

  afterEach(cleanup)

  it('keeps the row in the panel, and says queued instead of saved', async () => {
    render(<CaptureSharePage />)
    await act(async () => {
      fireEvent.click(within(panelTitled('Share sheet')).getByRole('button', { name: 'Save' }))
    })

    // The panel lists what the store holds, so the row the sheet queued is on the page.
    const panel = panelTitled('Waiting to send')
    await waitFor(() => expect(within(panel).getByText(SHARED)).toBeTruthy())
    expect(within(panel).queryByText('Nothing is waiting.')).toBeNull()

    // And the sheet does not claim the inbox about a capture that has not left the device.
    expect(screen.queryByRole('link', { name: 'Open the inbox' })).toBeNull()
    await waitFor(() =>
      expect(
        within(panelTitled('Share sheet')).getByText(/Saved on this device/),
      ).toBeTruthy(),
    )
  })
})
