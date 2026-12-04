/**
 * `/capture/share` with a full device (spec 17.08 CRL-005).
 *
 * The page is mounted with a quota estimate that says the device has almost nothing free. A scan is
 * saved, the write is refused, and the outbox panel must show a held row: the text, both numbers in
 * words, a Copy button that puts the text on the clipboard and a Retry button. After the quota is
 * raised the row stores and sends without a reload.
 *
 * Claims: the two numbers are in the accessible text; Copy writes the item text; Retry stores the
 * row once there is room and the capture is sent; a capture that fits says Saved.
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

const SCANNED = 'https://example.com/the-paper-on-sleep'

let quota = 0
let usage = 0
let setItem: ReturnType<typeof vi.spyOn> | null = null

function stubDevice(freeBytes: number) {
  quota = freeBytes
  usage = 0
  Object.defineProperty(navigator, 'storage', {
    configurable: true,
    value: { estimate: async () => ({ quota, usage }) },
  })
}

async function scanAndSave() {
  fireEvent.change(screen.getByLabelText('Scanned text'), { target: { value: SCANNED } })
  await act(async () => {
    fireEvent.click(screen.getByRole('button', { name: 'Save the scanned code to your inbox' }))
  })
}

function outboxPanel(): HTMLElement {
  const heading = screen.getByText('Waiting to send', { selector: 'h2' })
  return heading.closest('section') as HTMLElement
}

describe('/capture/share - a held capture on a full device', () => {
  beforeEach(() => {
    ;(globalThis as unknown as { React: unknown }).React = React
    cleanup()
    window.localStorage.clear()
    window.history.replaceState({}, '', '/capture/share')
    apiGet.mockClear()
    apiSend.mockClear()
    apiSend.mockImplementation(async () => ({ ok: true }))
    Object.defineProperty(window, 'indexedDB', { configurable: true, value: undefined })
  })

  afterEach(() => {
    setItem?.mockRestore()
    setItem = null
  })

  it('shows the text and both numbers, copies it, and sends it once there is room', async () => {
    stubDevice(8 * 1024)
    setItem = vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
      throw new DOMException('full', 'QuotaExceededError')
    })
    const writeText = vi.fn(async (_t: string) => {})
    Object.defineProperty(navigator, 'clipboard', { configurable: true, value: { writeText } })

    render(<CaptureSharePage />)
    await scanAndSave()

    const row = await waitFor(() => within(outboxPanel()).getByTestId('held-capture'))
    expect(row.textContent).toContain(SCANNED)
    expect(within(row).getByRole('alert').textContent).toMatch(
      /Not saved\. This capture needs \d+ KB and the device has \d+ KB free\./,
    )
    expect(apiSend).not.toHaveBeenCalled()

    await act(async () => {
      fireEvent.click(within(row).getByRole('button', { name: 'Copy text' }))
    })
    expect(writeText).toHaveBeenCalledTimes(1)
    expect(String(writeText.mock.calls[0]?.[0])).toContain(SCANNED)

    // The quota is raised and the write works again: Retry stores the row and the drain sends it.
    setItem.mockRestore()
    setItem = null
    stubDevice(500 * 1024 * 1024)
    await act(async () => {
      fireEvent.click(within(row).getByRole('button', { name: 'Retry now' }))
    })
    await waitFor(() => expect(apiSend).toHaveBeenCalledTimes(1))
    await waitFor(() => expect(screen.queryByTestId('held-capture')).toBeNull())
  })

  it('says Saved for a capture that fits', async () => {
    stubDevice(500 * 1024 * 1024)
    render(<CaptureSharePage />)
    await scanAndSave()
    await waitFor(() => expect(screen.getByText(/^Saved\./)).toBeTruthy())
    expect(screen.queryByTestId('held-capture')).toBeNull()
  })
})
