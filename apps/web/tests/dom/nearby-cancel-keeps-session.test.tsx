/**
 * Closing the pairing sheet is how a person cancels a pairing, so a cancel that never reached the
 * server must not be drawn as done (#2887).
 *
 * Before the fix, `cancelSession` swallowed the failure and then cleared the session, cleared the
 * error and closed the sheet: the screen said the pairing was gone while the server still held it.
 * These render the panel against a transport that refuses the cancel, and against one that accepts
 * it, and hold both to what the person sees.
 */
import React from 'react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { cleanup, render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { createTranslator } from '@learning-hub/core'

const t = createTranslator('en').t

const session = {
  sessionId: 'session-1',
  code: '482913',
  expiresAt: Date.now() + 120_000,
  attemptsRemaining: 5,
  peerDeviceId: null,
  peerName: null,
}

const cancelCalls = vi.fn()
let refuseCancel = true

vi.mock('next/link', () => ({
  default: ({ href, children }: { href: string; children?: React.ReactNode }) => (
    <a href={href}>{children}</a>
  ),
}))

vi.mock('@/motion', async (importOriginal) => {
  const actual = await importOriginal<typeof import('@/motion')>()
  return {
    ...actual,
    MotionSurface: ({ children }: { children?: React.ReactNode }) => <>{children}</>,
  }
})

// Keep the real module: the panel and `@/lib/device` reach it for `isTauri` and friends, and a mock
// that replaces it whole leaves those imports undefined. Only the two calls are stubbed.
vi.mock('@/lib/transport', async (importOriginal) => {
  const actual = await importOriginal<typeof import('@/lib/transport')>()
  return {
    ...actual,
    // The panel renders lists straight off these responses, so an empty object leaves `.length` on
    // undefined and the component throws before anything is on screen. Every list is empty here.
    apiGet: vi.fn(async (_path: string) => ({
      session: null,
      sessions: [],
      activeSessions: [],
      peers: [],
      conflicts: [],
      matches: [],
      records: [],
      hosting: [],
      local: { totals: { tables: 0, rows: 0 } },
    })),
    apiSend: vi.fn(async (_path: string, _method: string, body: { action?: string }) => {
      if (body?.action === 'start') return { session }
      if (body?.action === 'cancel') {
        cancelCalls(body)
        if (refuseCancel) throw new Error('the cancel did not reach the server')
        return { ok: true }
      }
      return {}
    }),
  }
})

import { NearbyPanel } from '../../src/components/NearbyPanel'

// The sheet header's close button carries the same accessible name as the action, so the action is
// picked out by its visible text.
function cancelAction() {
  return screen.getByText(t('nearby.pair.cancel'), { selector: 'button' })
}

async function openPairingSheet() {
  const user = userEvent.setup()
  render(<NearbyPanel />)
  await user.click(screen.getByRole('button', { name: new RegExp(t('nearby.pair.open'), 'i') }))
  await user.click(screen.getByRole('button', { name: new RegExp(t('nearby.pair.show'), 'i') }))
  // The code is on screen once the start call answers.
  await waitFor(() => expect(screen.getByText('482913')).toBeTruthy())
  return user
}

afterEach(() => {
  cleanup()
  refuseCancel = true
  cancelCalls.mockClear()
})

describe('cancelling a pairing', () => {
  it('keeps the session and says the cancel failed when the server refuses', async () => {
    const user = await openPairingSheet()
    await user.click(cancelAction())

    await waitFor(() => expect(screen.getByText(t('nearby.pair.error'))).toBeTruthy())
    // The live session is still on screen: the code and its countdown were not cleared.
    expect(screen.getByText('482913')).toBeTruthy()
    expect(cancelCalls).toHaveBeenCalledWith(expect.objectContaining({ action: 'cancel' }))
  })

  it('closes the sheet and drops the session when the cancel lands', async () => {
    refuseCancel = false
    const user = await openPairingSheet()
    await user.click(cancelAction())

    await waitFor(() => expect(screen.queryByText('482913')).toBeNull())
    expect(screen.queryByText(t('nearby.pair.error'))).toBeNull()
  })
})
