/**
 * `/capture/share`: a scanned code is classified before anything is saved, and a save goes through
 * the device outbox before it goes to the network (spec 17.34 QRS-002, 17.65 SWK-002).
 *
 * The page is mounted, not the panels: the scan panel, the share sheet and the outbox all live on
 * this one route, and the thing that can go wrong is the wiring between them - a classifier that is
 * correct on its own and never consulted, an outbox that is written but never drained, a queued
 * capture with no way to see or remove it.
 *
 * Claims: a blocked scheme is never offered a save; a shortened link is saved with its warning
 * shown; an offline save stays on the device and goes out when the connection returns; a queued
 * item can be deleted from the list.
 */
import React from 'react'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { act, cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react'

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

const OUTBOX_KEY = 'lh.capture.outbox.v1'

function queued(): unknown[] {
  return JSON.parse(window.localStorage.getItem(OUTBOX_KEY) ?? '[]') as unknown[]
}

function panel(title: string): HTMLElement {
  const heading = screen.getByText(title, { selector: 'h2' })
  const section = heading.closest('section')
  if (section === null) throw new Error(`no panel titled ${title}`)
  return section as HTMLElement
}

describe('/capture/share - scanned code and the device outbox', () => {
  beforeEach(() => {
    // The DOM config compiles JSX with the classic transform, so a client component that relies on
    // the automatic runtime needs React in scope for the harness only.
    ;(globalThis as unknown as { React: unknown }).React = React
    cleanup()
    window.localStorage.clear()
    window.history.replaceState({}, '', '/capture/share')
    apiGet.mockClear()
    apiSend.mockClear()
    apiSend.mockImplementation(async () => ({ ok: true }))
  })

  it('classifies a blocked scheme and never offers to save it', () => {
    render(<CaptureSharePage />)
    fireEvent.change(screen.getByLabelText('Scanned text'), {
      target: { value: 'javascript:alert(1)' },
    })

    expect(screen.getByText('Blocked')).toBeTruthy()
    expect(
      screen.getByText(
        'This code starts with a scheme that can run code or read files. It is not saved or opened.',
      ),
    ).toBeTruthy()
    expect(screen.queryByRole('button', { name: 'Save the scanned code to your inbox' })).toBeNull()
    expect(apiSend).not.toHaveBeenCalled()
  })

  it('saves a shortened link through the outbox and shows the warning first', async () => {
    render(<CaptureSharePage />)
    fireEvent.change(screen.getByLabelText('Scanned text'), {
      target: { value: 'https://bit.ly/abc123' },
    })

    expect(screen.getByText('bit.ly')).toBeTruthy()
    expect(screen.getByText('Shortened link: the real destination is hidden.')).toBeTruthy()

    await act(async () => {
      fireEvent.click(screen.getByRole('button', { name: 'Save the scanned code to your inbox' }))
    })

    await waitFor(() => expect(apiSend).toHaveBeenCalledTimes(1))
    const [path, method, body] = apiSend.mock.calls[0] as [string, string, Record<string, unknown>]
    expect(path).toBe('/api/hud/capture')
    expect(method).toBe('POST')
    expect(body.text).toBe('https://bit.ly/abc123')
    expect(body.sourceUrl).toBe('https://bit.ly/abc123')
    expect(String(body.clientId)).toMatch(/^web-/)

    await waitFor(() => expect(screen.getByText('Saved. It is in your inbox.')).toBeTruthy())
    // The send succeeded, so nothing is left waiting on the device.
    await waitFor(() => expect(queued()).toHaveLength(0))
  })

  it('keeps an offline save on the device and sends it when the connection returns', async () => {
    apiSend.mockImplementation(async () => {
      throw new Error('offline')
    })
    render(<CaptureSharePage />)
    fireEvent.change(screen.getByLabelText('Scanned text'), {
      target: { value: 'WIFI:T:WPA;S:Network;P:secret123;;' },
    })

    expect(screen.getByText('Wi-Fi network')).toBeTruthy()
    expect(
      screen.getByText('Only the network name is kept. The password is never saved.'),
    ).toBeTruthy()

    await act(async () => {
      fireEvent.click(screen.getByRole('button', { name: 'Save the scanned code to your inbox' }))
    })

    await waitFor(() =>
      expect(
        screen.getByText('Saved on this device. It will be sent when you are online.'),
      ).toBeTruthy(),
    )
    await waitFor(() => expect(queued()).toHaveLength(1))
    const waiting = panel('Waiting to send')
    expect(waiting.textContent).toContain('Waiting to send')

    // The connection comes back: the page drains on the online event, without a reload.
    apiSend.mockImplementation(async () => ({ ok: true }))
    await act(async () => {
      window.dispatchEvent(new window.Event('online'))
    })
    await waitFor(() => expect(queued()).toHaveLength(0))
    await waitFor(() =>
      expect(panel('Waiting to send').textContent).toContain('Nothing is waiting.'),
    )
  })

  it('lets a queued capture be deleted before it is sent', async () => {
    apiSend.mockImplementation(async () => {
      throw new Error('offline')
    })
    render(<CaptureSharePage />)
    fireEvent.change(screen.getByLabelText('Scanned text'), {
      target: { value: '9780306406157' },
    })
    expect(screen.getByText('Book code (ISBN)')).toBeTruthy()

    await act(async () => {
      fireEvent.click(screen.getByRole('button', { name: 'Save the scanned code to your inbox' }))
    })
    await waitFor(() => expect(queued()).toHaveLength(1))

    await act(async () => {
      fireEvent.click(screen.getByRole('button', { name: 'Delete this waiting item' }))
    })
    await waitFor(() => expect(queued()).toHaveLength(0))
    await waitFor(() =>
      expect(panel('Waiting to send').textContent).toContain('Nothing is waiting.'),
    )
  })

  it('says offline storage is not active instead of pretending it cleared something', async () => {
    render(<CaptureSharePage />)
    await act(async () => {
      fireEvent.click(screen.getByRole('button', { name: 'Clear offline data from this device' }))
    })
    await waitFor(() =>
      expect(screen.getByText('Offline storage is not active in this browser.')).toBeTruthy(),
    )
  })
})
