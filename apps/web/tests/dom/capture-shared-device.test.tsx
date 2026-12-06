/**
 * Capture on a shared device (CAP-34, spec 17.06 CAP-007).
 *
 * Three sessions, three answers, all read from state a person can actually be in: a guest session is
 * the app's own reading session flag, and a kiosk session is the device flag a kiosk launcher sets.
 * The rules are `captureControl` and `addressVisible` in `@learning-hub/core/capture/shared-device`;
 * this file checks that the surfaces ask them: a guest keeps every tool and is told the items leave,
 * a kiosk gets no tools and no capture address, and the screen a session starts from states both
 * rules before anyone chooses one.
 */
import React from 'react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { cleanup, render, screen, waitFor } from '@testing-library/react'
import { createTranslator } from '@learning-hub/core/i18n'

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

import { CaptureTools } from '../../src/components/capture/CaptureTools'
import { GuestSessionBar } from '../../src/components/reading/GuestSessionBar'
import { KIOSK_KEY, setKioskSession } from '../../src/lib/capture-session'

const { t } = createTranslator('en')
const GUEST_FLAG = 'reading.guest'

beforeEach(() => {
  ;(globalThis as unknown as { React: unknown }).React = React
  window.localStorage.clear()
  window.sessionStorage.clear()
  apiGet.mockClear()
  apiSend.mockClear()
})

afterEach(cleanup)

describe('a guest session', () => {
  it('keeps every capture tool and says the items leave with the session', async () => {
    window.sessionStorage.setItem(GUEST_FLAG, '1')
    render(<CaptureTools />)
    await waitFor(() => expect(screen.getByTestId('capture-session-notice')).toBeTruthy())
    expect(screen.getByText(t('capture.device.guestWarning'))).toBeTruthy()
    // Every tab is still offered: a guest captures, the items are what is temporary.
    expect(screen.getByRole('tab', { name: 'Voice' })).toBeTruthy()
  })
})

describe('a kiosk session', () => {
  it('offers no capture tool at all, and says why', async () => {
    setKioskSession(true)
    expect(window.sessionStorage.getItem(KIOSK_KEY)).toBe('1')
    render(<CaptureTools />)
    await waitFor(() => expect(screen.getByTestId('capture-kiosk')).toBeTruthy())
    expect(screen.getByText(t('capture.device.kioskNoCapture'))).toBeTruthy()
    expect(screen.queryByRole('tab')).toBeNull()
  })

  it('shows no capture address on the mail panel', async () => {
    setKioskSession(true)
    const { CaptureMailPanel } = await import('../../src/components/capture/CaptureMailPanel')
    apiGet.mockImplementation(async () => ({
      addresses: [
        {
          id: 'a1',
          address: 'mainlocalpartvalue@in.learninghub.app',
          label: 'Main',
          tags: [],
          main: true,
          revokedAt: null,
          createdAt: '2026-12-01T00:00:00.000Z',
        },
      ],
      rules: { allow: [], block: [] },
      held: [],
      heldCount: 0,
      usage: { messages: { used: 0, limit: 200 }, megabytes: { used: 0, limit: 200 } },
      abuse: { reported: false, count: 0 },
      rotation: { hours: 24 },
      aliasLimit: 10,
      senderCount: 0,
      mailLive: true,
    }))
    render(<CaptureMailPanel />)
    await waitFor(() => expect(screen.getByTestId('capture-mail-kiosk')).toBeTruthy())
    expect(screen.queryByTestId('capture-mail-address')).toBeNull()
    expect(screen.getByText(t('capture.device.kioskNoAddress'))).toBeTruthy()
  })
})

describe('the screen a session starts from', () => {
  it('states both shared-device rules before anyone chooses a session', () => {
    render(<GuestSessionBar />)
    expect(screen.getByTestId('shared-device-notice')).toBeTruthy()
    expect(screen.getByText(t('capture.device.notice'))).toBeTruthy()
    expect(screen.getByText(t('capture.device.noticeGuest'))).toBeTruthy()
    expect(screen.getByText(t('capture.device.noticeKiosk'))).toBeTruthy()
  })
})
