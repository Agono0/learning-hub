/**
 * `/capture/share` scan tab: a camera frame is decoded by the browser's detector, shown with its type
 * and host before anything is saved, and saved through the device outbox as a scan from a printed page.
 *
 * Claims: a URL shows its host and warnings and saves with scan provenance; a `javascript:` payload is
 * refused and nothing is saved; a Wi-Fi payload keeps the network name only; no detector gives one line
 * and the manual box; the camera is stopped after a read; a save with the network off stays queued.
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

import { CodeScanPanel } from '../../src/components/capture/CodeScanPanel'

const stop = vi.fn()
let payload = ''

function stubCamera() {
  const track = { stop, getCapabilities: () => ({ torch: true }), applyConstraints: vi.fn() }
  const getUserMedia = vi.fn(async (_c: unknown) => ({
    getTracks: () => [track],
    getVideoTracks: () => [track],
  }))
  Object.defineProperty(navigator, 'mediaDevices', { value: { getUserMedia }, configurable: true })
  return getUserMedia
}

function stubDetector() {
  class FakeDetector {
    async detect() {
      return [{ rawValue: payload }]
    }
  }
  ;(window as unknown as { BarcodeDetector: unknown }).BarcodeDetector = FakeDetector
}

async function scanOf(value: string) {
  payload = value
  render(<CodeScanPanel />)
  await act(async () => {
    fireEvent.click(screen.getByRole('button', { name: 'Open camera' }))
  })
  await waitFor(() => expect(screen.getByText(/Type: /)).toBeTruthy(), { timeout: 2000 })
}

describe('scan tab decode', () => {
  beforeEach(() => {
    ;(globalThis as unknown as { React: unknown }).React = React
    cleanup()
    window.localStorage.clear()
    apiSend.mockClear()
    apiSend.mockImplementation(async () => ({ ok: true }))
    stop.mockClear()
    stubDetector()
  })
  afterEach(() => {
    delete (window as unknown as { BarcodeDetector?: unknown }).BarcodeDetector
  })

  it('asks for the rear camera, shows host and warning, saves as a scan', async () => {
    const getUserMedia = stubCamera()
    await scanOf('https://bit.ly/abc123')
    expect(getUserMedia).toHaveBeenCalledWith({ video: { facingMode: 'environment' } })
    expect(screen.getByText('bit.ly')).toBeTruthy()
    expect(screen.getByText('Shortened link: the real destination is hidden.')).toBeTruthy()
    expect(stop).toHaveBeenCalled()
    expect(apiSend).not.toHaveBeenCalled()
    expect(screen.queryByRole('link')).toBeNull()

    await act(async () => {
      fireEvent.click(screen.getByRole('button', { name: 'Save this scan' }))
    })
    await waitFor(() => expect(apiSend).toHaveBeenCalledTimes(1))
    const body = (apiSend.mock.calls[0] as [string, string, Record<string, unknown>])[2]
    expect(body.surface).toBe('scan')
    // The printed-page record is the tag: the capture schema has no fromPrintedPage field (S22).
    expect(body.fromPrintedPage).toBeUndefined()
    expect(body.sourceUrl).toBe('https://bit.ly/abc123')
    expect(body.tags).toContain('printed-page')
  })

  it('refuses a javascript: payload and saves nothing', async () => {
    stubCamera()
    await scanOf('javascript:alert(1)')
    expect(
      screen.getByText(
        'This code starts with a scheme that can run code or read files. It is not saved or opened.',
      ),
    ).toBeTruthy()
    expect(screen.queryByRole('button', { name: 'Save this scan' })).toBeNull()
    expect(apiSend).not.toHaveBeenCalled()
  })

  it('keeps only the network name of a Wi-Fi payload', async () => {
    stubCamera()
    await scanOf('WIFI:T:WPA;S:Cafe;P:secret123;;')
    expect(screen.getByText('Wi-Fi network')).toBeTruthy()
    expect(document.body.textContent).not.toContain('secret123')
    await act(async () => {
      fireEvent.click(screen.getByRole('button', { name: 'Save this scan' }))
    })
    await waitFor(() => expect(apiSend).toHaveBeenCalledTimes(1))
    const body = (apiSend.mock.calls[0] as [string, string, Record<string, unknown>])[2]
    expect(body.text).toBe('Wi-Fi network: Cafe')
  })

  it('stays queued on the device when the network is off', async () => {
    stubCamera()
    apiSend.mockImplementation(async () => {
      throw new Error('offline')
    })
    await scanOf('https://example.com/a')
    await act(async () => {
      fireEvent.click(screen.getByRole('button', { name: 'Save this scan' }))
    })
    await waitFor(() =>
      expect(
        screen.getByText('Saved on this device. It will be sent when you are online.'),
      ).toBeTruthy(),
    )
  })

  it('says so in one line without a detector and still takes typed codes', () => {
    delete (window as unknown as { BarcodeDetector?: unknown }).BarcodeDetector
    render(<CodeScanPanel />)
    expect(screen.getByText(/cannot read codes with the camera/)).toBeTruthy()
    expect(screen.queryByRole('button', { name: 'Open camera' })).toBeNull()
    fireEvent.change(screen.getByLabelText('Type or paste the code'), {
      target: { value: 'https://example.com' },
    })
    expect(screen.getByText('example.com')).toBeTruthy()
  })
})
