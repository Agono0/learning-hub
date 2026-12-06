// @vitest-environment happy-dom
/**
 * The nearby discovery panel (spec 26 DISC-001, DISC-005, DISC-010, DISC-073, LSYN-017, LSYN-019).
 *
 * The panel is only worth having if it tells the truth about two objects it does not own, so the
 * test drives the real ones: a real `DiscoveryController` fed real mDNS response bytes, and a real
 * `LanSessionHost` over a fake port binder. Nothing here stubs the panel's own logic, which is the
 * point: a switch that flips its own label but not the controller would pass a mock and fail a user.
 *
 * The default vitest project runs on node, and this file clicks buttons, so it asks for a document
 * for itself instead of moving into `tests/dom/`, where the naming convention is `.tsx`.
 */
import React from 'react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { act, cleanup, fireEvent, render, screen } from '@testing-library/react'
import { DiscoveryController } from '@learning-hub/core/discovery/controller'
import { LanSessionHost } from '@learning-hub/core/local-sync/lan-session-host'
import { LanSessionServer } from '@learning-hub/core/local-sync/lan-server'
import { addressRecords, serviceRecords } from '@learning-hub/core/discovery/announce'
import { buildResponse, decodeDnsMessage } from '@learning-hub/core/discovery/wire'
import { type AdvertisedService } from '@learning-hub/core/discovery/announce'
import { DiscoveryPanel } from '../src/components/DiscoveryPanel'
import { openNativeDiscovery } from '../src/lib/discovery-bridge'

const NOW_MS = 1_700_000_000_000
const DEVICE_ID = 'a1b2c3d4e5f60718'

const ownService: AdvertisedService = {
  instanceName: 'Kitchen',
  port: 0,
  hostName: 'kitchen.local.',
  addresses: ['192.168.1.42'],
  txt: { version: 1, capabilities: ['lan'], deviceId: DEVICE_ID },
}

const peerService: AdvertisedService = {
  instanceName: 'Desk',
  port: 4517,
  hostName: 'desk.local.',
  addresses: ['192.168.1.77'],
  txt: { version: 1, capabilities: ['lan'], deviceId: 'b1b2c3d4e5f60718' },
}

function makeDiscovery(): DiscoveryController {
  return new DiscoveryController({
    service: ownService,
    deviceId: DEVICE_ID,
    now: () => NOW_MS,
    random: () => 0,
    transport: { send: () => {}, close: () => {} },
    interfaces: () => ['wifi'],
  })
}

/** A controller that keeps what it sends, so a test can read the packets as the network would. */
function makeSendingDiscovery(
  sent: Uint8Array[],
  now: () => number = () => NOW_MS,
): DiscoveryController {
  return new DiscoveryController({
    service: ownService,
    deviceId: DEVICE_ID,
    now,
    random: () => 0,
    transport: {
      send: (bytes) => sent.push(bytes),
      close: () => {},
    },
    interfaces: () => ['wifi'],
  })
}

/** One peer answering as it would on the wire: a PTR, its SRV and TXT, and the host's A record. */
function hearPeer(discovery: DiscoveryController): void {
  const bytes = buildResponse({
    answers: [...serviceRecords(peerService), ...addressRecords(peerService)],
  })
  discovery.handleMessage(bytes)
}

function makeHost(discovery: DiscoveryController): LanSessionHost {
  const server = new LanSessionServer({
    sessionId: 'session-1',
    sessionToken: 'proof',
    handlers: {
      manifest: () => ({ status: 200 }),
      fetchChunk: () => ({ status: 200 }),
      pushChunk: () => ({ status: 201 }),
      ack: () => ({ status: 204 }),
    },
  })
  return new LanSessionHost({
    server,
    discovery,
    binder: { bind: () => ({ port: 41_237 }), close: () => {} },
    instanceName: 'Kitchen',
  })
}

function whenLabel(ms: number): string {
  return new Intl.DateTimeFormat('en', { dateStyle: 'medium', timeStyle: 'short' }).format(
    new Date(ms),
  )
}

afterEach(cleanup)

describe('nearby discovery panel', () => {
  it('shows the controller state on the switch, and moves the controller when it is used', () => {
    const discovery = makeDiscovery()
    render(React.createElement(DiscoveryPanel, { discovery, locale: 'en' }))

    const toggle = screen.getByRole('switch')
    expect(toggle.getAttribute('aria-checked')).toBe('false')
    expect(screen.getByRole('status').textContent).toContain('Discovery is off.')

    fireEvent.click(toggle)

    expect(toggle.getAttribute('aria-checked')).toBe('true')
    expect(discovery.isRunning).toBe(true)
    expect(screen.getByRole('status').textContent).toContain('Scanning this network.')

    fireEvent.click(toggle)

    expect(toggle.getAttribute('aria-checked')).toBe('false')
    expect(discovery.isRunning).toBe(false)
  })

  it('renders a controller that is already scanning as on', () => {
    const discovery = makeDiscovery()
    discovery.start('continuous')
    render(React.createElement(DiscoveryPanel, { discovery, locale: 'en' }))

    expect(screen.getByRole('switch').getAttribute('aria-checked')).toBe('true')
  })

  it('lists a discovered peer with its address and the last time it was heard', () => {
    const discovery = makeDiscovery()
    hearPeer(discovery)
    render(React.createElement(DiscoveryPanel, { discovery, locale: 'en' }))

    expect(screen.getByText('Desk')).toBeTruthy()
    expect(screen.getByText('desk.local:4517')).toBeTruthy()
    expect(screen.getByText(whenLabel(NOW_MS))).toBeTruthy()
  })

  it('surfaces the session address when a session starts, and clears it when it stops', () => {
    const discovery = makeDiscovery()
    const host = makeHost(discovery)
    render(React.createElement(DiscoveryPanel, { discovery, session: host, locale: 'en' }))

    expect(screen.queryByText('Kitchen.local:41237')).toBeNull()

    fireEvent.click(screen.getByText('Start a local session'))

    expect(screen.getByText('Kitchen.local:41237')).toBeTruthy()
    expect(host.session).toEqual({ port: 41_237, instanceName: 'Kitchen' })

    fireEvent.click(screen.getByText('Stop session'))

    expect(screen.queryByText('Kitchen.local:41237')).toBeNull()
    expect(host.session).toBeNull()
  })

  it('keeps asking the network while the switch is on', () => {
    vi.useFakeTimers()
    try {
      vi.setSystemTime(NOW_MS)
      const sent: Uint8Array[] = []
      // The controller schedules against its own clock, so this one moves with the timers.
      const discovery = makeSendingDiscovery(sent, () => Date.now())
      render(React.createElement(DiscoveryPanel, { discovery, locale: 'en' }))

      fireEvent.click(screen.getByRole('switch'))
      const firstQuery = sent.length
      expect(firstQuery).toBeGreaterThan(0)

      act(() => {
        vi.advanceTimersByTime(3_000)
      })

      // The controller schedules its own questions; the panel is what makes time pass for it.
      expect(sent.length).toBeGreaterThan(firstQuery)
    } finally {
      vi.useRealTimers()
    }
  })

  it('announces the session port to the network when a session starts', () => {
    const sent: Uint8Array[] = []
    const discovery = makeSendingDiscovery(sent)
    const host = makeHost(discovery)
    render(React.createElement(DiscoveryPanel, { discovery, session: host, locale: 'en' }))

    fireEvent.click(screen.getByText('Start a local session'))

    // A device that answers questions has to say what port it answers on, and that port comes from
    // the listener, never from a constant (DISC-009 rule 5).
    const ports = sent
      .map((bytes) => decodeDnsMessage(bytes))
      .flatMap((message) => message?.answers ?? [])
      .flatMap((record) => (record.data.type === 'SRV' ? [record.data.port] : []))
    expect(ports).toContain(41_237)
    expect(discovery.isAdvertising).toBe(true)
  })

  it('says plainly that this build cannot answer while it scans', () => {
    const discovery = makeDiscovery()
    render(React.createElement(DiscoveryPanel, { discovery, locale: 'en' }))

    fireEvent.click(screen.getByRole('switch'))

    // An empty list under a switch that says "scanning" reads as broken unless the panel says what
    // this build cannot do. The shell has no listener yet, so nothing here can answer a question.
    expect(screen.getByText(/cannot answer a question yet/)).toBeTruthy()
  })

  it('promises an answer only when this build can open a session', () => {
    const discovery = makeDiscovery()
    const host = makeHost(discovery)
    render(React.createElement(DiscoveryPanel, { discovery, session: host, locale: 'en' }))

    fireEvent.click(screen.getByRole('switch'))

    expect(screen.getByText('Scanning. A device can take a few seconds to answer.')).toBeTruthy()
    expect(screen.queryByText(/cannot answer a question yet/)).toBeNull()
  })

  it('has no native bridge to open outside the desktop shell', async () => {
    const bridge = await openNativeDiscovery(ownService, DEVICE_ID)
    expect(bridge).toBeNull()
  })

  it('says why there are no controls when this build has no packet bridge', () => {
    render(React.createElement(DiscoveryPanel, { locale: 'en' }))

    expect(screen.queryByRole('switch')).toBeNull()
    expect(screen.getByText(/needs the desktop app/)).toBeTruthy()
  })
})
