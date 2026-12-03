/**
 * Nearby devices, clearing the sync history asks first (spec 26 LSYN-030, folder 41 rule 3).
 *
 * Clearing is destructive and it reads like a storage setting, so the panel must not do it on one
 * press. This test pins the two presses: the first shows what will be forgotten, with the counts on
 * screen, and sends nothing; only the second sends the clear. It also pins the cancel, because a
 * confirmation whose "keep it" still cleared would be worse than no confirmation at all.
 */
import React from 'react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react'

const sendCalls: { url: string; method: string; body: unknown }[] = []

vi.mock('@/lib/transport', () => ({
  apiGet: (url: string) => {
    if (url === '/api/nearby/history') {
      return Promise.resolve({
        storage: { events: { count: 7 }, sessions: { count: 2 } },
        gaps: [],
        peerHealth: [],
        activity: [],
      })
    }
    if (url === '/api/nearby/preview') {
      return Promise.resolve({ local: { totals: { tables: 3, rows: 12 } } })
    }
    if (url.startsWith('/api/nearby/events')) {
      return Promise.resolve({ heldStream: { gap: null, stillHeld: 0, released: 0 } })
    }
    if (url === '/api/nearby/peers') return Promise.resolve({ peers: [] })
    if (url === '/api/nearby/session') return Promise.resolve({ sessions: [], records: [] })
    if (url === '/api/nearby/conflicts') return Promise.resolve({ conflicts: [] })
    return Promise.resolve({})
  },
  apiSend: (url: string, method: string, body: unknown) => {
    sendCalls.push({ url, method, body })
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

describe('NearbyPanel > clearing the sync history', () => {
  beforeEach(() => {
    sendCalls.length = 0
  })

  afterEach(() => {
    cleanup()
  })

  it('shows what the history holds before anything is cleared', async () => {
    render(<NearbyPanel locale="en" />)
    expect(await screen.findByText('7 events and 2 sessions kept on this device')).toBeTruthy()
  })

  it('asks first, says what will be forgotten, and sends nothing on the first press', async () => {
    render(<NearbyPanel locale="en" />)
    await screen.findByText('7 events and 2 sessions kept on this device')
    fireEvent.click(screen.getByRole('button', { name: 'Clear sync history' }))
    expect(await screen.findByText('Clear the sync history?')).toBeTruthy()
    expect(
      screen.getByText(
        'This forgets 7 events and 2 sessions on this device. Your synced content is not touched.',
      ),
    ).toBeTruthy()
    expect(sendCalls).toHaveLength(0)
  })

  it('clears on the second, deliberate press', async () => {
    render(<NearbyPanel locale="en" />)
    await screen.findByText('7 events and 2 sessions kept on this device')
    fireEvent.click(screen.getByRole('button', { name: 'Clear sync history' }))
    fireEvent.click(await screen.findByRole('button', { name: 'Clear it' }))
    await waitFor(() =>
      expect(sendCalls).toEqual([
        { url: '/api/nearby/history', method: 'POST', body: { action: 'clear' } },
      ]),
    )
  })

  it('keeps everything when a person changes their mind', async () => {
    render(<NearbyPanel locale="en" />)
    await screen.findByText('7 events and 2 sessions kept on this device')
    fireEvent.click(screen.getByRole('button', { name: 'Clear sync history' }))
    fireEvent.click(await screen.findByRole('button', { name: 'Keep it' }))
    await waitFor(() => expect(screen.queryByText('Clear the sync history?')).toBeNull())
    expect(sendCalls).toHaveLength(0)
  })
})
