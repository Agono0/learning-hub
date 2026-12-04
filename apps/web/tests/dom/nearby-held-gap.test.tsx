/**
 * Nearby devices, the "changes did not arrive" line (spec 26 LSYN-030).
 *
 * The route reports a gap when this device fell behind the nearby stream. A route that reports it
 * and a panel that never renders it is the same as no report, so this test renders the panel with
 * a gap in the answer and reads the sentence a person would see, in English and in Arabic. It
 * fails if the callout is removed from the panel.
 */
import React from 'react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { cleanup, render, screen } from '@testing-library/react'

const EN =
  'Some changes from your other devices did not arrive. This device will pick them up the next time it syncs.'
const AR =
  'لم تصل بعض التغييرات من أجهزتك الأخرى. سيلتقطها هذا الجهاز في المرة القادمة التي يزامن فيها.'

let gap: string | null = 'cursor-ahead-of-stream'

vi.mock('@/lib/transport', () => ({
  apiGet: (url: string) => {
    if (url.startsWith('/api/nearby/events')) {
      return Promise.resolve({ heldStream: { gap, stillHeld: 0, released: 0 } })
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

describe('NearbyPanel > a gap in the stream', () => {
  beforeEach(() => {
    gap = 'cursor-ahead-of-stream'
  })

  afterEach(() => {
    cleanup()
  })

  it('says the changes did not arrive, in English', async () => {
    render(<NearbyPanel locale="en" />)
    expect(await screen.findByText(EN)).toBeTruthy()
  })

  it('says it in Arabic too', async () => {
    render(<NearbyPanel locale="ar" />)
    expect(await screen.findByText(AR)).toBeTruthy()
  })

  it('says nothing when the route reports no gap', async () => {
    gap = null
    render(<NearbyPanel locale="en" />)
    await screen.findByText('Nearby devices')
    expect(screen.queryByText(EN)).toBeNull()
  })
})
