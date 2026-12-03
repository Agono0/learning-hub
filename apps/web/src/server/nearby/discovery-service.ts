/**
 * The nearby discovery service (spec 26 DISC-001, DISC-004, DISC-010, DISC-039).
 *
 * One controller per process, wrapped so a route can ask it three questions: what is it doing,
 * who has it found, and please scan. The peers come from the controller's events into a map here,
 * which keeps the controller's own surface untouched and gives the sheet a stable list to read.
 *
 * Advertising stays off. Turning it on means announcing a service whose SRV record must carry the
 * port of a listener that is actually running, and the LAN session listener is not started by any
 * route yet, so a device that advertised now would publish a port nobody answers on. The sheet
 * says so instead of pretending.
 */
import {
  DiscoveryController,
  type AdvertisedService,
  type DiscoveredPeer,
  type DiscoveryPacketTransport,
  type DiscoveryState,
} from '@learning-hub/core'
import { discoveredPeersRepo, peerIdentityRepo } from '@learning-hub/db'
import { SERVICE_TYPE } from '@learning-hub/core'
import { createMdnsTransport } from './mdns-transport'

export interface DiscoveryView {
  state: DiscoveryState
  /** False until a LAN listener exists to point the SRV record at. */
  advertising: boolean
  /** Why advertising cannot be turned on yet, or null once it can. */
  advertisingUnavailable: string | null
  /** Peers that answered and are not lost, best first. */
  peers: DiscoveredPeer[]
  /** The last transport failure, cleared by a successful scan. */
  error: string | null
}

export interface DiscoveryServiceOptions {
  /** Test seam: a transport built without a real socket. */
  transportFactory?: (
    onMessage: (bytes: Uint8Array) => void,
    onError: (message: string) => void,
  ) => DiscoveryPacketTransport
  now?: () => number
}

const ADVERTISING_UNAVAILABLE = 'no LAN listener is running to advertise'

/** A lost peer's row is kept this long, so the sheet can show it went away, then it is pruned. */
const LOST_PEER_RETENTION_MS = 7 * 24 * 60 * 60_000

function advertisedDeviceId(): string {
  try {
    return peerIdentityRepo.getPeerIdentity()?.deviceId ?? 'unadvertised'
  } catch {
    return 'unadvertised'
  }
}

export interface DiscoveryService {
  view(): DiscoveryView
  /**
   * Points the SRV record at a listener that is actually running and turns advertising on
   * (DISC-009 rule 5). The listener binds first; this is the second half of that order.
   */
  serveOn(port: number, instanceName: string): DiscoveryView
  /** Goodbye first, then stop advertising; the listener closes after this. */
  stopServing(): DiscoveryView
  /** Starts a scan; a scan already running is restarted, never stacked (DISC-010 rule 6). */
  start(instanceName: string): Promise<DiscoveryView>
  stop(): DiscoveryView
}

/** Orders peers for display: resolved first, then by name, so a usable device is at the top. */
export function sortDiscoveredPeers(peers: readonly DiscoveredPeer[]): DiscoveredPeer[] {
  return [...peers].sort((a, b) => {
    if (a.state !== b.state) {
      if (a.state === 'resolved') return -1
      if (b.state === 'resolved') return 1
    }
    return a.instanceName.localeCompare(b.instanceName)
  })
}

export function createDiscoveryService(options: DiscoveryServiceOptions = {}): DiscoveryService {
  const peers = new Map<string, DiscoveredPeer>()
  let state: DiscoveryState = 'idle'
  let listeningPort: number | null = null
  let error: string | null = null
  let controller: DiscoveryController | null = null

  const view = (): DiscoveryView => ({
    state,
    advertising: listeningPort !== null,
    advertisingUnavailable: listeningPort === null ? ADVERTISING_UNAVAILABLE : null,
    peers: sortDiscoveredPeers([...peers.values()].filter((peer) => peer.state !== 'lost')),
    error,
  })

  const build = (instanceName: string): DiscoveryController => {
    let inbound: (bytes: Uint8Array) => void = () => undefined
    const transport = options.transportFactory
      ? options.transportFactory(
          (bytes) => inbound(bytes),
          (message) => {
            error = message
          },
        )
      : createMdnsTransport({
          onMessage: (bytes) => inbound(bytes),
          onError: (message) => {
            error = message
          },
        })

    // Our own stable id goes in the TXT record, so a peer can match this advertisement to the
    // device it paired with (DISC-034 rule 2). Best effort: a process without a database still
    // scans, it just cannot be recognised yet.
    const deviceId = advertisedDeviceId()
    const service: AdvertisedService = {
      instanceName: instanceName.trim().slice(0, 30) || 'this device',
      // No listener is bound yet, so the port is a placeholder that advertising never publishes.
      port: 0,
      hostName: 'this-device.local.',
      addresses: [],
      txt: { version: 1, capabilities: [], deviceId },
    }

    const next = new DiscoveryController({
      service,
      deviceId,
      transport,
      interfaces: () => ['wifi'],
      now: options.now,
    })
    inbound = (bytes) => next.handleMessage(bytes, 'wifi')
    next.onEvent((event) => {
      if (event.type === 'found' || event.type === 'resolved') {
        peers.set(event.peer.fqdn, event.peer)
        // Keep what the scan saw, so a paired device still has an address after a restart and
        // after the sheet stops scanning (DISC-005). A row is a candidate, never trust.
        try {
          discoveredPeersRepo.upsertDiscoveredPeer({
            instanceName: event.peer.instanceName,
            serviceType: SERVICE_TYPE,
            transport: 'lan',
            host: event.peer.host ?? null,
            port: event.peer.port ?? null,
            txt: JSON.stringify({ did: event.peer.deviceId ?? '' }),
            firstSeen: event.peer.firstSeenMs,
            lastSeen: event.peer.lastSeenMs,
            state: event.peer.state === 'resolved' ? 'resolved' : 'found',
          })
        } catch {
          // A storage failure must not stop a scan; the live list still works.
        }
      } else if (event.type === 'lost') {
        // The event carries the name, not the peer: drop every fqdn that showed that name.
        for (const [key, peer] of peers) {
          if (peer.instanceName === event.instanceName) peers.delete(key)
        }
        // The stored sighting stays, marked lost, so a cached address is never mistaken for a live
        // one and the row can be pruned later (DISC-004 rule 3, DISC-005 rule 4).
        try {
          discoveredPeersRepo.markPeerLost(SERVICE_TYPE, event.instanceName)
        } catch {
          // A storage failure must not stop a scan.
        }
      }
      state = next.currentState
    })
    return next
  }

  return {
    view,
    async start(instanceName: string): Promise<DiscoveryView> {
      error = null
      // Scans write sightings, so they also clear the ones that went away long ago.
      try {
        discoveredPeersRepo.pruneLostPeers(Date.now() - LOST_PEER_RETENTION_MS)
      } catch {
        // Pruning is housekeeping: a failure here must not stop the scan.
      }
      if (!controller) controller = build(instanceName)
      controller.start('continuous')
      // A transport that could not open a socket leaves its message here: that is the honest state.
      state = error ? 'error' : controller.currentState
      return view()
    },
    serveOn(port: number, instanceName: string): DiscoveryView {
      if (!controller) controller = build(instanceName)
      if (!error) state = controller.currentState
      controller.setServicePort(port)
      controller.setAdvertising(true)
      listeningPort = port
      state = controller.currentState
      return view()
    },
    stopServing(): DiscoveryView {
      controller?.setAdvertising(false)
      listeningPort = null
      return view()
    },
    stop(): DiscoveryView {
      controller?.stop()
      controller = null
      listeningPort = null
      state = 'idle'
      return view()
    },
  }
}
