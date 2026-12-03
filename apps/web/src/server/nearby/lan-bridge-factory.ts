/**
 * Which bridge hosts a session's listener: the Next server opens a node:http listener, the desktop
 * hub worker relays to the shell's native socket. Either way the route builds one `LanSessionServer`
 * over `bridge.binder`, so there is one set of rules. The node bridge loads lazily so the worker
 * bundle never pulls in `node:http`.
 */
import type { LanConnection, LanPortBinder } from '@learning-hub/core/local-sync/lan-server'

export interface HostedLanBridge {
  binder: LanPortBinder
  readonly port: number | null
  listen(): Promise<number>
  close(): Promise<void>
}
export type LanBridgeFactory = (
  handle: (connection: LanConnection) => Promise<unknown>,
) => HostedLanBridge | Promise<HostedLanBridge>

let override: LanBridgeFactory | null = null

/** The hub worker calls this once with the relay when the shell can listen. */
export function setLanBridgeFactory(factory: LanBridgeFactory | null): void {
  override = factory
}

export async function createHostedLanBridge(
  handle: (connection: LanConnection) => Promise<unknown>,
): Promise<HostedLanBridge> {
  if (override) return override(handle)
  const { createLanBridge } = await import('./lan-bridge')
  return createLanBridge(handle)
}
