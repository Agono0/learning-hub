/**
 * `/capture/share` codes tab (CAP-15): scan history with a clear button, QR creation with its size and
 * level on screen, barcode notes titled with the code, and a vCard shown as text only.
 */
import React from 'react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { act, cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react'

const apiSend = vi.fn(async (_path: string, _method: string, _body?: unknown) => ({ ok: true }))

vi.mock('../../src/lib/transport', async (importOriginal) => {
  const actual = await importOriginal<typeof import('../../src/lib/transport')>()
  return {
    ...actual,
    apiGet: vi.fn(async () => ({})),
    apiSend: (...args: unknown[]) => apiSend(...(args as [string, string, unknown])),
  }
})

import { ScanExtrasPanel } from '../../src/components/capture/ScanExtrasPanel'
import { readScanHistory } from '../../src/lib/scan-history'

function readCode(value: string) {
  fireEvent.change(screen.getByLabelText('Type or paste a code'), { target: { value } })
  fireEvent.click(screen.getByRole('button', { name: 'Read this code' }))
}

describe('scan extras', () => {
  beforeEach(() => {
    ;(globalThis as unknown as { React: unknown }).React = React
    cleanup()
    window.localStorage.clear()
    apiSend.mockClear()
  })
  afterEach(() => cleanup())

  it('history lists decoded scans with kind and clears with one button', () => {
    render(<ScanExtrasPanel />)
    readCode('https://example.com/a')
    readCode('hello there')
    expect(screen.getByText('Decoded: Plain text.')).toBeTruthy()
    expect(screen.getAllByText('Web link').length).toBeGreaterThan(0)
    expect(readScanHistory()).toHaveLength(2)
    fireEvent.click(screen.getByRole('button', { name: 'Clear scan history' }))
    expect(readScanHistory()).toHaveLength(0)
    expect(screen.getByText('No scans yet on this device.')).toBeTruthy()
  })

  it('history never keeps a Wi-Fi password, card text or a blocked payload', () => {
    render(<ScanExtrasPanel />)
    readCode('WIFI:T:WPA;S:Cafe;P:secret123;;')
    readCode('BEGIN:VCARD\nFN:Sam\nEND:VCARD')
    readCode('javascript:alert(1)')
    const stored = window.localStorage.getItem(Object.keys(window.localStorage)[0]!) ?? ''
    expect(stored).not.toContain('secret123')
    expect(stored).not.toContain('Sam')
    expect(stored).not.toContain('javascript')
    expect(readScanHistory()).toHaveLength(2)
  })

  it('creates a QR code on the device and names its size and level', () => {
    render(<ScanExtrasPanel />)
    fireEvent.change(screen.getByLabelText('Link to encode'), {
      target: { value: 'https://example.com/' },
    })
    fireEvent.click(screen.getByRole('button', { name: 'Create code' }))
    expect(screen.getByRole('img', { name: 'QR code for https://example.com/' })).toBeTruthy()
    expect(screen.getByText(/25 by 25 modules.*level L/)).toBeTruthy()
  })

  it('refuses a QR for something that is not a web link', () => {
    render(<ScanExtrasPanel />)
    fireEvent.change(screen.getByLabelText('Link to encode'), { target: { value: 'javascript:1' } })
    fireEvent.click(screen.getByRole('button', { name: 'Create code' }))
    expect(screen.getByText(/starts with http/)).toBeTruthy()
    expect(screen.queryByRole('img')).toBeNull()
  })

  it('turns an ISBN into a note titled with the code, with a lookup link that is not fetched', async () => {
    const fetchSpy = vi.spyOn(globalThis, 'fetch')
    render(<ScanExtrasPanel />)
    readCode('978-0-306-40615-7')
    expect(screen.getByText('9780306406157', { selector: 'span' })).toBeTruthy()
    const link = screen.getByRole('link', { name: 'Look it up' }) as HTMLAnchorElement
    expect(link.href).toBe('https://openlibrary.org/isbn/9780306406157')
    await act(async () => {
      fireEvent.click(screen.getByRole('button', { name: 'Save as a note' }))
    })
    await waitFor(() => expect(screen.getByText('Saved a note titled 9780306406157.')).toBeTruthy())
    const body = apiSend.mock.calls.at(-1)?.[2] as { sourceTitle?: string } | undefined
    expect(body?.sourceTitle).toBe('9780306406157')
    expect(fetchSpy).not.toHaveBeenCalled()
    fetchSpy.mockRestore()
  })

  it('a product barcode becomes a note with no lookup link', () => {
    render(<ScanExtrasPanel />)
    readCode('4006381333931')
    expect(screen.getByText('4006381333931', { selector: 'span' })).toBeTruthy()
    expect(screen.queryByRole('link', { name: 'Look it up' })).toBeNull()
  })

  it('shows a vCard as text only', () => {
    render(<ScanExtrasPanel />)
    readCode('BEGIN:VCARD\nFN:Sam Lee\nEND:VCARD')
    expect(screen.getByText(/FN:Sam Lee/, { selector: 'pre' })).toBeTruthy()
    expect(screen.getByText(/not read into a contact/)).toBeTruthy()
    expect(screen.queryByRole('button', { name: /contact/i })).toBeNull()
  })
})
