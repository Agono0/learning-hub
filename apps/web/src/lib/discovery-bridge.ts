'use client'

/**
 * The native side of local discovery (spec 26 DISC-001, DISC-004, DISC-010, LSYN-017).
 *
 * The shell owns the multicast socket: it opens one, forwards every datagram it hears, and sends
 * what the controller asks it to send, to the mDNS group and nowhere else. Packet bytes are built
 * here, in `packages/core/src/discovery`, which has the wire codec and its tests; the shell is a
 * pipe and does not parse or construct DNS.
 *
 * Advertising is not decided here. `LanSessionHost` turns it on when a listener is bound, because a
 * device that answers questions is claiming a session it can serve (LSYN-017 rule 1).
 *
 * Off the desktop shell there is no bridge: `openNativeDiscovery` returns null and the panel keeps
 * its honest notice instead of pretending to scan.
 */
import {
  DiscoveryController,
  addressRecords,
  buildResponse,
  serviceRecords,
} from '@learning-hub/core'
import type { AdvertisedService, DiscoveryPacketTransport } from '@learning-hub/core'
import { getDeviceIdentity } from '@/lib/device'
import { isTauri } from '@/lib/transport'

/** The shell's packet event; the payload is the datagram as bytes plus the sender's address. */
const PACKET_EVENT = 'discovery://packet'

export interface NativeDiscovery {
  /** Fed by the shell's packets; its peers and state are what the panel renders. */
  controller: DiscoveryController
  /** Closes the shell's socket and detaches the listener. Safe to call twice. */
  close(): Promise<void>
}

interface PacketPayload {
  bytes?: number[]
  from?: string
}

/**
 * Opens the native bridge, or returns null when this build has no shell to open it in.
 *
 * `service` names what this device would advertise once a session binds its port; discovery itself
 * only reads until then.
 */
export async function openNativeDiscovery(
  service: AdvertisedService,
  deviceId: string,
): Promise<NativeDiscovery | null> {
  if (!isTauri) return null
  const [{ invoke }, { listen }] = await Promise.all([
    import('@tauri-apps/api/core'),
    import('@tauri-apps/api/event'),
  ])
  const transport: DiscoveryPacketTransport = {
    // The shell's destination is fixed to the mDNS group and port, so the payload is all that is
    // chosen here. A send that fails must not take the panel down with it: the controller's next
    // pump tries again.
    send: (bytes) => {
      void invoke('discovery_send', { packet: Array.from(bytes) }).catch(() => {})
    },
    close: () => {},
  }
  const controller = new DiscoveryController({
    service,
    deviceId,
    transport,
    interfaces: () => ['wifi'],
  })
  const unlisten = await listen<PacketPayload>(PACKET_EVENT, (event) => {
    const bytes = event.payload?.bytes
    if (!Array.isArray(bytes) || bytes.length === 0) return
    controller.handleMessage(Uint8Array.from(bytes))
  })
  await invoke('discovery_open')
  let closed = false
  return {
    controller,
    async close() {
      if (closed) return
      closed = true
      unlisten()
      await invoke('discovery_close')
    },
  }
}

/**
 * Tells the shell which port a hosted session is listening on, so it can advertise it on the
 * network (the host side of a session; the guest learns the address from discovery). The webview
 * still has no send path of its own: this asks the shell's `discovery_announce` command. Returns
 * false off the desktop shell, or when the shell has no such command yet, so the caller can say
 * that nothing is advertised instead of pretending it is.
 */
export async function announceServedPort(port: number): Promise<boolean> {
  if (!isTauri) return false
  try {
    const { invoke } = await import('@tauri-apps/api/core')
    await invoke('discovery_announce', { packet: Array.from(announcementFor(port)) })
    return true
  } catch {
    return false
  }
}

/**
 * The announcement packet for the port a session bound, built here because core owns the codec:
 * PTR, SRV and TXT for this device's one service type, with the granted port in the SRV so a peer
 * never learns a fixed one (DISC-009 rule 5). The shell only carries the bytes.
 */
function announcementFor(port: number): Uint8Array {
  const identity = getDeviceIdentity()
  const service: AdvertisedService = {
    instanceName: identity.name,
    port,
    hostName: `${identity.name}.local.`,
    addresses: [],
    txt: { version: 1, capabilities: ['lan'], deviceId: identity.deviceId },
  }
  return buildResponse({ answers: [...serviceRecords(service), ...addressRecords(service)] })
}
