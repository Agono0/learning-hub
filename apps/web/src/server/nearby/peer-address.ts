/**
 * The last known address of a paired device (spec 26 DISC-005, DISC-009 rule 5, LSYN-006).
 *
 * A scan is not the only way to reach a device that is already paired: multicast can be blocked on
 * a network while the two devices still see each other, so a sync has to be able to use the address
 * the pair was last seen at. Two sources, live first:
 *
 * 1. what this process's scan currently resolves (fresh, but only while a scan is running);
 * 2. what a past scan stored in `discovered_peers` (survives restarts; may be stale).
 *
 * A cached address is a candidate, never a fact: the session dials it and reports honestly when
 * nothing answers. Nothing here authorizes anything (DISC-073 rule 3).
 */
import { discoveredPeersRepo } from '@learning-hub/db'
import { discoveryService } from './discovery-singleton'

export interface PeerAddress {
  host: string
  port: number
  source: 'live' | 'cache'
}

function addressFrom(txt: string): string | null {
  try {
    const parsed = JSON.parse(txt) as { did?: unknown }
    return typeof parsed.did === 'string' && parsed.did.length > 0 ? parsed.did : null
  } catch {
    return null
  }
}

/** The address to dial for one paired device, or null when nothing is known. */
export function lastAddressForDevice(deviceId: string): PeerAddress | null {
  const wanted = deviceId.trim()
  if (!wanted) return null
  const live = discoveryService
    .view()
    .peers.find((peer) => peer.deviceId === wanted && peer.host && peer.port)
  if (live?.host && live.port) return { host: live.host, port: live.port, source: 'live' }
  const cached = discoveredPeersRepo
    .listDiscoveredPeers()
    .find((row) => addressFrom(row.txt) === wanted && row.host && row.port)
  if (cached?.host && cached.port) return { host: cached.host, port: cached.port, source: 'cache' }
  return null
}
