/**
 * Nearby devices, a cancel that never reached the server (#2887).
 *
 * Closing the pairing sheet is how a person cancels a pairing, and `cancelSession` sent the cancel
 * with `.catch(() => undefined)` and then cleared the session anyway. When the request did not
 * arrive, the pairing stayed open on the other device while this screen said it was gone. The
 * cancel is now awaited: a failure keeps the session on screen and says what happened.
 */
import React from 'react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react'

const sends: { body: unknown }[] = []

const snapshot = {
  sessionId: 's-1',
  status: 'awaiting_confirm',
  code: '482 913',
  expiresAt: Date.now() + 120_000,
  attemptsRemaining: 5,
  failure: null,
}

vi.mock('@/lib/transport', () => ({
  apiGet: (url: string) => {
    if (url === '/api/nearby/peers') return Promise.resolve({ peers: [] })
    if (url === '/api/nearby/session') return Promise.resolve({ sessions: [], records: [] })
    if (url === '/api/nearby/conflicts') return Promise.resolve({ conflicts: [] })
    if (url === '/api/nearby/history')
      return Promise.resolve({
        storage: { events: { count: 0 }, sessions: { count: 0 } },
        gaps: [],
        peerHealth: [],
        activity: [],
      })
    if (url.startsWith('/api/nearby/events'))
      return Promise.resolve({ heldStream: { gap: null, stillHeld: 0, released: 0 } })
    return Promise.resolve({})
  },
  apiSend: (url: string, method: string, body: unknown) => {
    sends.push({ body })
    const action = (body as { action?: string } | undefined)?.action
    if (url === '/api/nearby/pairing' && action === 'start')
      return Promise.resolve({ session: snapshot })
    if (url === '/api/nearby/pairing' && action === 'cancel')
      return Promise.reject(new Error('server said no'))
    return Promise.resolve({})
  },
  HubApiError: class extends Error {},
}))

vi.mock('@/lib/discovery-bridge', () => ({
  openNativeDiscovery: () => Promise.resolve(null),
  announceServedPort: () => undefined,
}))

vi.mock('@/lib/device', () => ({
  getDeviceIdentity: () => ({ deviceId: 'device-a', displayName: 'This device' }),
}))

import { NearbyPanel } from '../../src/components/NearbyPanel'

beforeEach(() => {
  sends.length = 0
})
afterEach(cleanup)

describe('NearbyPanel > cancelling a pairing', () => {
  it('keeps the session on screen and says the cancel did not go through', async () => {
    render(<NearbyPanel locale="en" />)
    fireEvent.click(await screen.findByRole('button', { name: 'Pair a device' }))
    fireEvent.click(await screen.findByRole('button', { name: 'Show a code' }))
    await waitFor(() => expect(screen.getByText('482 913')).toBeTruthy())

    fireEvent.click(screen.getAllByRole('button', { name: 'Cancel' })[0]!)

    await waitFor(() => expect(screen.getByText(/Couldn't cancel that pairing/)).toBeTruthy())
    // The pairing is still live on the other device, so it is still on screen here.
    expect(screen.getByText('482 913')).toBeTruthy()
  })
})
