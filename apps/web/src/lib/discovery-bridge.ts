'use client'

/**
 * The native side of local discovery (spec 26 DISC-001, DISC-004, DISC-010).
 *
 * The shell owns the multicast socket: it asks for our one service type and forwards every answer it
 * hears. The webview never gets a send path, so the transport below drops whatever the controller
 * would have sent and only feeds packets in. Decoding stays in core, where the wire codec has tests.
 *
 * Off the desktop shell there is no bridge: `openNativeDiscovery` returns null and the panel keeps
 * its honest notice instead of pretending to scan.
 */
import { DiscoveryController } from '@learning-hub/core'
import type { AdvertisedService, DiscoveryPacketTransport } from '@learning-hub/core'
import { isTauri } from '@/lib/transport'

/** The shell's packet event; the payload is the datagram as bytes plus the responder's address. */
const PACKET_EVENT = 'discovery://packet'

export interface NativeDiscovery {
  /** Fed by the shell's packets; its peers and state are what the panel renders. */
  controller: DiscoveryController
  /** Stops the shell's loop and detaches the listener. Safe to call twice. */
  close(): Promise<void>
}

interface PacketPayload {
  bytes?: number[]
  from?: string
}

/**
 * Opens the native bridge, or returns null when this build has no shell to open it in.
 *
 * `service` names what this device would advertise; discovery here only reads, so the port is the
 * one a session will bind later and the addresses stay empty until that session exists.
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
    // Nothing is sent from the webview: the shell builds and sends the question itself.
    send: () => {},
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
  await invoke('discovery_start')
  let closed = false
  return {
    controller,
    async close() {
      if (closed) return
      closed = true
      unlisten()
      await invoke('discovery_stop')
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
    await invoke('discovery_announce', { port })
    return true
  } catch {
    return false
  }
}
