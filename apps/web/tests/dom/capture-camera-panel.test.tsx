/**
 * The live camera on /ingest (CAP-16, spec 17.05 OCR-004 rules 1 and 2).
 *
 * What matters: our own sentence comes before the browser asks, the back camera is what is asked
 * for, the framing guide is on screen while the camera is open, and a refusal leaves the file
 * import in place with a settings sentence instead of a dead end.
 */
import React from 'react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react'
import { createTranslator } from '@learning-hub/core/i18n'
import { CameraScanPanel } from '../../src/components/capture/intake/CameraScanPanel'

const en = createTranslator('en').t

// CAP-23: the camera's consent answer is remembered per device, so each case here starts with no
// answer. Without this, one Allow would make every later case skip the question.
beforeEach(() => {
  window.localStorage.removeItem('lh.capture.consent.v1')
})

afterEach(() => {
  cleanup()
  vi.restoreAllMocks()
})

/**
 * A real MediaStream with the track list the test wants. The panel hands the stream to
 * `video.srcObject` on the next animation frame, and a browser (and happy-dom) refuses anything that
 * is not a MediaStream, so a bare object literal threw after the test had finished.
 */
function fakeStream(tracks: { stop: () => void }[] = []) {
  return Object.assign(new MediaStream(), { getTracks: () => tracks })
}

function mockCamera(getUserMedia: () => Promise<unknown>) {
  const spy = vi.fn(getUserMedia)
  Object.defineProperty(navigator, 'mediaDevices', {
    configurable: true,
    value: { getUserMedia: spy },
  })
  return spy
}

describe('CameraScanPanel live camera', () => {
  it('says the local-only sentence first, then opens the back camera with a framing guide', async () => {
    const stop = vi.fn()
    const spy = mockCamera(async () => fakeStream([{ stop }]))
    render(<CameraScanPanel />)
    expect(screen.queryByTestId('camera-permission')).toBeNull()
    fireEvent.click(screen.getByText(en('capture.camera.open')))
    expect(screen.getByText(en('capture.camera.permissionLocal'))).toBeTruthy()
    // Nothing has asked the browser yet: the sentence comes first.
    expect(spy).not.toHaveBeenCalled()
    fireEvent.click(screen.getByText(en('capture.camera.allow')))
    await waitFor(() => expect(screen.getByTestId('camera-guide')).toBeTruthy())
    expect(spy).toHaveBeenCalledWith({ video: { facingMode: 'environment' } })
    // Closing the camera stops the stream.
    fireEvent.click(screen.getByText(en('capture.camera.close')))
    expect(stop).toHaveBeenCalled()
    expect(screen.queryByTestId('camera-guide')).toBeNull()
  })

  it('names the upload in the sentence when upload is on', () => {
    mockCamera(async () => fakeStream())
    render(<CameraScanPanel />)
    fireEvent.click(screen.getByLabelText(en('capture.camera.uploadToggle')))
    fireEvent.click(screen.getByText(en('capture.camera.open')))
    expect(screen.getByText(en('capture.camera.permissionUpload'))).toBeTruthy()
  })

  it('a refusal says so and leaves the file import open', async () => {
    mockCamera(async () => {
      throw Object.assign(new Error('no'), { name: 'NotAllowedError' })
    })
    render(<CameraScanPanel />)
    fireEvent.click(screen.getByText(en('capture.camera.open')))
    fireEvent.click(screen.getByText(en('capture.camera.allow')))
    await waitFor(() =>
      expect(screen.getByText(new RegExp(en('capture.camera.denied')))).toBeTruthy(),
    )
    expect(screen.queryByTestId('camera-guide')).toBeNull()
    expect(
      (screen.getByText(en('capture.camera.add')) as HTMLElement).closest('button'),
    ).toBeTruthy()
  })

  it('a browser with no camera says so and keeps the file import', () => {
    Object.defineProperty(navigator, 'mediaDevices', { configurable: true, value: undefined })
    render(<CameraScanPanel />)
    fireEvent.click(screen.getByText(en('capture.camera.open')))
    fireEvent.click(screen.getByText(en('capture.camera.allow')))
    expect(screen.getByText(en('capture.camera.unavailable'))).toBeTruthy()
    expect(screen.getByText(en('capture.camera.add'))).toBeTruthy()
  })
})
