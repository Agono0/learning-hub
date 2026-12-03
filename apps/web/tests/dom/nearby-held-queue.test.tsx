/**
 * Nearby devices, the held queue behind the warning (spec 26 LSYN-030).
 *
 * A device can be behind without being lost: history is still arriving, nothing is wrong, and the
 * panel should say how much is waiting rather than show an empty section. It can also be lost, in
 * which case the warning is the sentence that matters and "nothing is waiting" next to it would be a
 * contradiction. This covers all three states and the button that asks again now.
 */
import React from 'react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react'

const GAP = 'Some changes from your other devices did not arrive. This device will pick them up the next time it syncs.'

let gap: string | null = null
let stillHeld = 0
let eventCalls = 0

vi.mock('@/lib/transport', () => ({
  apiGet: (url: string) => {
    if (url.startsWith('/api/nearby/events')) {
      eventCalls += 1
      return Promise.resolve({ heldStream: { gap, stillHeld, released: 0 } })
    }
    if (url === '/api/nearby/peers') return Promise.resolve({ peers: [] })
    if (url === '/api/nearby/session') return Promise.resolve({ sessions: [], records: [] })
    return Promise.resolve({})
  },
  apiSend: () => Promise.resolve({}),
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

describe('NearbyPanel > the held queue', () => {
  beforeEach(() => {
    gap = null
    stillHeld = 0
    eventCalls = 0
  })

  afterEach(() => {
    cleanup()
  })

  it('says how many items are still arriving', async () => {
    stillHeld = 3
    render(<NearbyPanel locale="en" />)
    expect(await screen.findByText('Waiting on 3 item(s)')).toBeTruthy()
    expect(screen.queryByText('Nothing is waiting.')).toBeNull()
  })

  it('says nothing is waiting when the queue is empty and nothing is wrong', async () => {
    render(<NearbyPanel locale="en" />)
    expect(await screen.findByText('Nothing is waiting.')).toBeTruthy()
    expect(screen.queryByText(GAP)).toBeNull()
  })

  it('shows the warning and the reason, and does not also claim nothing is waiting', async () => {
    gap = 'cursor-ahead-of-stream'
    stillHeld = 0
    render(<NearbyPanel locale="en" />)
    expect(await screen.findByText(GAP)).toBeTruthy()
    expect(await screen.findByText('Reason: cursor-ahead-of-stream')).toBeTruthy()
    expect(screen.queryByText('Nothing is waiting.')).toBeNull()
  })

  it('asks the route again when a person presses Check now', async () => {
    render(<NearbyPanel locale="en" />)
    await screen.findByText('Nothing is waiting.')
    const before = eventCalls
    fireEvent.click(screen.getByRole('button', { name: 'Check now' }))
    await waitFor(() => expect(eventCalls).toBeGreaterThan(before))
  })
})
