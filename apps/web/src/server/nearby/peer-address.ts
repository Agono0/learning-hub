/**
 * The last address a past scan stored for a paired device (spec 26 DISC-005, DISC-009 rule 5,
 * LSYN-006).
 *
 * This is the fallback for `run` when the caller did not pass an address. The normal path is the
 * client: the device learns the host and port from native discovery and passes them. This lookup
 * reads `discovered_peers`, which survives a restart but can be stale, and nothing on the web
 * server writes it yet, so it often answers null. A cached address is a candidate, never a fact:
 * the session dials it and reports honestly when nothing answers. Nothing here authorizes anything
 * (DISC-073 rule 3).
 */
import { TXT_KEY_DEVICE_ID } from '@learning-hub/core/discovery/constants'
import * as discoveredPeersRepo from '@learning-hub/db/repos/discovered-peers'

export interface PeerAddress {
  host: string
  port: number
  /** The protocol version the peer advertised in its sighting, when it carried one (DISC-054). */
  version?: number
}

function deviceIdFrom(txt: string): string | null {
  try {
    const parsed = JSON.parse(txt) as Record<string, unknown>
    const value = parsed[TXT_KEY_DEVICE_ID]
    return typeof value === 'string' && value.length > 0 ? value : null
  } catch {
    return null
  }
}

/** The version a stored sighting carried, when it carried one. */
function versionFrom(txt: string): number | undefined {
  try {
    const parsed = JSON.parse(txt) as { version?: unknown }
    return typeof parsed.version === 'number' ? parsed.version : undefined
  } catch {
    return undefined
  }
}

/** The stored address for one paired device (newest sighting first), or null when none is known. */
export function lastAddressForDevice(deviceId: string): PeerAddress | null {
  const wanted = deviceId.trim()
  if (!wanted) return null
  const row = discoveredPeersRepo
    .listDiscoveredPeers()
    .find((r) => deviceIdFrom(r.txt) === wanted && r.host && r.port)
  if (!row?.host || !row.port) return null
  const host = row.host.endsWith('.') ? row.host.slice(0, -1) : row.host
  const version = versionFrom(row.txt)
  return version === undefined ? { host, port: row.port } : { host, port: row.port, version }
}
