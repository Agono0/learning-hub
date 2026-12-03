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
import { afterEach, describe, expect, it } from 'vitest'
import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import {
  DiscoveryController,
  LanSessionHost,
  LanSessionServer,
  addressRecords,
  buildResponse,
  serviceRecords,
} from '@learning-hub/core'
import type { AdvertisedService } from '@learning-hub/core'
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
