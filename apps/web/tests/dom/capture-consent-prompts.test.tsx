/**
 * The three capture permissions ask their own question (CAP-23, spec 17.06 CAP-008).
 *
 * One case per kind and per answer, driven the way a person drives them: press Record, press Open
 * camera, press Allow, press Not now. What is being pinned is not the markup but the order and the
 * memory: nothing opens before the answer, an Allow is remembered so the question is asked once per
 * device, a "not now" leaves one control off with a way back on this screen, and a microphone the
 * browser has since refused says where it is turned back on instead of doing nothing.
 *
 * The clipboard half has no prompt to drive: the capture surfaces read it only inside a paste, and
 * the last case below is the source check that says so, because a rule that is true by construction
 * is the one most likely to stop being true quietly.
 */
import React from 'react'
import { readFileSync, readdirSync, statSync } from 'node:fs'
import { join } from 'node:path'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react'
import { createTranslator } from '@learning-hub/core'

const apiGet = vi.fn(async (_path: string) => ({}) as Record<string, unknown>)
const apiSend = vi.fn(async (_path: string, _method: string, _body?: unknown) => ({ ok: true }))

vi.mock('../../src/lib/transport', async (importOriginal) => {
  const actual = await importOriginal<typeof import('../../src/lib/transport')>()
  return {
    ...actual,
    apiGet: (...args: unknown[]) => apiGet(...(args as [string])),
    apiSend: (...args: unknown[]) => apiSend(...(args as [string, string, unknown])),
  }
})

import { VoiceCapturePanel } from '../../src/components/capture/VoiceCapturePanel'
import { CameraScanPanel } from '../../src/components/capture/intake/CameraScanPanel'
import { CONSENT_KEY } from '../../src/lib/capture-consent-store'

const { t } = createTranslator('en')

/** A recorder the panel can construct, since happy-dom has none. */
class FakeRecorder {
  static instances = 0
  mimeType = 'audio/webm'
  ondataavailable: ((event: { data: Blob }) => void) | null = null
  onstop: (() => void) | null = null
  constructor(public stream: unknown) {
    FakeRecorder.instances += 1
  }
  start(): void {}
  stop(): void {}
}

function mockMicrophone(getUserMedia: () => Promise<unknown>) {
  const spy = vi.fn(getUserMedia)
  Object.defineProperty(navigator, 'mediaDevices', {
    configurable: true,
    value: { getUserMedia: spy },
  })
  return spy
}

function mockCamera(getUserMedia: () => Promise<unknown>) {
  const spy = vi.fn(getUserMedia)
  Object.defineProperty(navigator, 'mediaDevices', {
    configurable: true,
    value: { getUserMedia: spy },
  })
  return spy
}

beforeEach(() => {
  ;(globalThis as unknown as { React: unknown }).React = React
  ;(globalThis as unknown as { MediaRecorder: unknown }).MediaRecorder = FakeRecorder
  window.localStorage.removeItem(CONSENT_KEY)
  apiGet.mockClear()
  apiSend.mockClear()
})

afterEach(() => {
  cleanup()
  vi.restoreAllMocks()
  window.localStorage.removeItem(CONSENT_KEY)
})

describe('the microphone', () => {
  it('asks once, names what is recorded, and opens nothing before the answer', async () => {
    const spy = mockMicrophone(async () => ({ getTracks: () => [{ stop: vi.fn() }] }))
    render(<VoiceCapturePanel />)
    fireEvent.click(screen.getByText('Record'))
    // Our sentence first, and the device is untouched.
    expect(screen.getByTestId('microphone-consent')).toBeTruthy()
    expect(screen.getByText(t('capture.consent.microphone'))).toBeTruthy()
    expect(screen.getByText(t('capture.consent.title'))).toBeTruthy()
    expect(spy).not.toHaveBeenCalled()
    fireEvent.click(screen.getByText(t('capture.consent.allow')))
    await waitFor(() => expect(spy).toHaveBeenCalledTimes(1))
    expect(FakeRecorder.instances).toBe(1)
  })

  it('remembers an Allow, so the second press starts without asking again', async () => {
    const spy = mockMicrophone(async () => ({ getTracks: () => [{ stop: vi.fn() }] }))
    const first = render(<VoiceCapturePanel />)
    fireEvent.click(screen.getByText('Record'))
    fireEvent.click(screen.getByText(t('capture.consent.allow')))
    await waitFor(() => expect(spy).toHaveBeenCalledTimes(1))
    expect(JSON.parse(window.localStorage.getItem(CONSENT_KEY) ?? '{}')).toEqual({
      microphone: 'granted',
    })
    first.unmount()
    render(<VoiceCapturePanel />)
    await waitFor(() => expect(screen.queryByTestId('microphone-consent')).toBeNull())
    fireEvent.click(screen.getByText('Record'))
    await waitFor(() => expect(spy).toHaveBeenCalledTimes(2))
    expect(screen.queryByTestId('microphone-consent')).toBeNull()
  })

  it('asks the microphone question in place, without claiming to be modal', async () => {
    mockMicrophone(async () => ({ getTracks: () => [{ stop: vi.fn() }] }))
    render(<VoiceCapturePanel />)
    fireEvent.click(screen.getByText('Record'))
    const block = screen.getByTestId('microphone-consent')
    // A panel in the page: nothing traps the Tab key or inerts what is behind it, so it must not
    // tell a screen reader that the rest of the page is unreachable.
    expect(block.getAttribute('role')).toBe('dialog')
    expect(block.getAttribute('aria-modal')).toBeNull()
  })

  it('leaves one control off after "not now", and turns it back on from here', async () => {
    const spy = mockMicrophone(async () => ({ getTracks: () => [{ stop: vi.fn() }] }))
    render(<VoiceCapturePanel />)
    fireEvent.click(screen.getByText('Record'))
    fireEvent.click(screen.getByText(t('capture.consent.notNow')))
    expect(spy).not.toHaveBeenCalled()
    expect(screen.getByTestId('microphone-off')).toBeTruthy()
    expect(screen.getByText(t('capture.consent.declined.microphone'))).toBeTruthy()
    const record = screen.getByText('Record').closest('button') as HTMLButtonElement
    expect(record.disabled).toBe(true)
    // The way back is on this screen, because the browser was never asked.
    fireEvent.click(screen.getByText(t('capture.consent.askAgain')))
    expect(screen.getByTestId('microphone-consent')).toBeTruthy()
  })

  it('says where the microphone is turned back on when the browser has revoked it', async () => {
    window.localStorage.setItem(CONSENT_KEY, JSON.stringify({ microphone: 'granted' }))
    Object.defineProperty(navigator, 'permissions', {
      configurable: true,
      value: { query: async () => ({ state: 'denied' }) },
    })
    const spy = mockMicrophone(async () => ({ getTracks: () => [{ stop: vi.fn() }] }))
    render(<VoiceCapturePanel />)
    fireEvent.click(screen.getByText('Record'))
    await waitFor(() => expect(screen.getByTestId('microphone-off')).toBeTruthy())
    expect(screen.getByText(t('capture.consent.reEnable.microphone'))).toBeTruthy()
    expect(spy).not.toHaveBeenCalled()
  })
})

describe('the camera', () => {
  it('asks its own question once, then opens without asking again', async () => {
    const stop = vi.fn()
    const spy = mockCamera(async () => ({ getTracks: () => [{ stop }] }))
    render(<CameraScanPanel />)
    fireEvent.click(screen.getByText(t('capture.camera.open')))
    expect(screen.getByTestId('camera-permission')).toBeTruthy()
    expect(spy).not.toHaveBeenCalled()
    fireEvent.click(screen.getByText(t('capture.camera.allow')))
    await waitFor(() => expect(screen.getByTestId('camera-live')).toBeTruthy())
    expect(spy).toHaveBeenCalledTimes(1)
    expect(JSON.parse(window.localStorage.getItem(CONSENT_KEY) ?? '{}')).toEqual({
      camera: 'granted',
    })
    // Close, then open again: the answer is remembered, so no second question.
    fireEvent.click(screen.getByText(t('capture.camera.close')))
    fireEvent.click(screen.getByText(t('capture.camera.open')))
    await waitFor(() => expect(spy).toHaveBeenCalledTimes(2))
    expect(screen.queryByTestId('camera-permission')).toBeNull()
  })

  it('keeps only the camera off after "not now", with the file import still open', async () => {
    mockCamera(async () => ({ getTracks: () => [] }))
    render(<CameraScanPanel />)
    fireEvent.click(screen.getByText(t('capture.camera.open')))
    fireEvent.click(screen.getByText(t('capture.camera.notNow')))
    expect(screen.getByTestId('camera-declined')).toBeTruthy()
    expect(screen.getByText(t('capture.consent.declined.camera'))).toBeTruthy()
    // A page can still be imported from a file: only the camera was declined.
    expect(screen.getByText(t('capture.camera.add'))).toBeTruthy()
    fireEvent.click(screen.getByText(t('capture.consent.askAgain')))
    expect(screen.getByTestId('camera-permission')).toBeTruthy()
  })
})

describe('the clipboard', () => {
  it('is never read outside a paste by any capture surface', () => {
    // The suite runs from apps/web, and this one case reads source rather than rendering it.
    const root = join(process.cwd(), 'src/components/capture')
    const offenders: string[] = []
    const walk = (dir: string) => {
      for (const name of readdirSync(dir)) {
        const path = join(dir, name)
        if (statSync(path).isDirectory()) {
          walk(path)
          continue
        }
        if (!/\.tsx?$/.test(name)) continue
        const source = readFileSync(path, 'utf8')
        if (/clipboard\s*\.?\s*\??\.\s*readText/.test(source)) offenders.push(name)
      }
    }
    walk(root)
    // A paste button is the only reader. Nothing in the capture surface reads the clipboard in the
    // background, and `clipboardRead(true)` is what a paste would pass; with no reader there is no
    // path that could pass `false`.
    expect(offenders).toEqual([])
  })
})
