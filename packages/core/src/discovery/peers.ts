/**
 * The discovered-peer registry (spec 26-local-sync-device-discovery: DISC-001, DISC-005,
 * DISC-010, DISC-039, DISC-072, DISC-073).
 *
 * Discovery produces candidate peers and nothing more: a peer entry is never proof of identity
 * and never authorizes a session (DISC-073 rule 3, DISC-001 rule 5).
 *
 * Rules encoded here:
 * - A peer is `found` when a PTR arrives, `resolved` when SRV and TXT arrive, and `lost` when it
 *   expires or says goodbye (DISC-001 Data, DISC-005).
 * - Ambiguous peers (two hosts disagreeing about one name) are marked and never auto-connected
 *   (DISC-039 rules 3 and 4).
 * - `lastSeenMs` moves only on a live response, never on a read (DISC-005 rule 5).
 * - Address churn is counted for diagnostics only; it never changes trust (DISC-073 rule 2).
 */
import { SCAN_WINDOW_MS } from './constants'

export type PeerState = 'found' | 'resolved' | 'lost'

export interface DiscoveredPeer {
  instanceName: string
  /** The service instance's fully qualified name, the key peers are tracked under. */
  fqdn: string
  state: PeerState
  host?: string
  port?: number
  version?: number
  capabilities: string[]
  /** Opaque device id from TXT, when the peer published one. */
  deviceId?: string
  firstSeenMs: number
  lastSeenMs: number
  ambiguous: boolean
  /** Address changes seen in the last minute, for diagnostics only (DISC-073 rule 2). */
  addressChurn: number
  lastAddress?: string
}

export type DiscoveryEvent =
  | { type: 'found'; peer: DiscoveredPeer }
  | { type: 'resolved'; peer: DiscoveredPeer }
  | { type: 'lost'; instanceName: string }
  | { type: 'ambiguous'; instanceName: string }
  | { type: 'renamed'; oldName: string; newName: string }
  | { type: 'empty'; scannedMs: number }

export class PeerRegistry {
  private readonly peers = new Map<string, DiscoveredPeer>()
  private scanStartedAtMs: number | null = null
  private emptyEmitted = false

  /** Starts a scan window; an already running scan is never stacked (DISC-010 rule 6). */
  beginScan(nowMs: number): void {
    if (this.scanStartedAtMs !== null) return
    this.scanStartedAtMs = nowMs
    this.emptyEmitted = false
  }

  /** Ends the scan window. Returns true when the window ended with no peers (DISC-010 rule 5). */
  endScanIfDue(nowMs: number): boolean {
    if (this.scanStartedAtMs === null) return false
    if (nowMs - this.scanStartedAtMs < SCAN_WINDOW_MS) return false
    if (this.emptyEmitted) return false
    this.scanStartedAtMs = null
    if (this.peers.size === 0) {
      this.emptyEmitted = true
      return true
    }
    return false
  }

  list(): DiscoveredPeer[] {
    return [...this.peers.values()].sort((a, b) => a.instanceName.localeCompare(b.instanceName))
  }

  get(fqdn: string): DiscoveredPeer | undefined {
    return this.peers.get(fqdn)
  }

  /** A PTR answer names a new candidate (DISC-001 rule 5: a candidate, nothing more). */
  found(
    fqdn: string,
    instanceName: string,
    nowMs: number,
  ): { peer: DiscoveredPeer; isNew: boolean } {
    const existing = this.peers.get(fqdn)
    if (existing) {
      existing.state = existing.state === 'lost' ? 'found' : existing.state
      existing.lastSeenMs = nowMs
      return { peer: existing, isNew: false }
    }
    const peer: DiscoveredPeer = {
      instanceName,
      fqdn,
      state: 'found',
      capabilities: [],
      firstSeenMs: nowMs,
      lastSeenMs: nowMs,
      ambiguous: false,
      addressChurn: 0,
    }
    this.peers.set(fqdn, peer)
    return { peer, isNew: true }
  }

  /** SRV and TXT answers complete a candidate. */
  resolved(
    fqdn: string,
    details: {
      host: string
      port: number
      version?: number
      capabilities?: string[]
      deviceId?: string
    },
    nowMs: number,
  ): DiscoveredPeer | undefined {
    const peer = this.peers.get(fqdn)
    if (!peer) return undefined
    if (peer.lastAddress !== undefined && peer.lastAddress !== details.host) peer.addressChurn += 1
    peer.lastAddress = details.host
    peer.host = details.host
    peer.port = details.port
    peer.version = details.version
    peer.capabilities = details.capabilities ?? peer.capabilities
    peer.deviceId = details.deviceId ?? peer.deviceId
    peer.state = 'resolved'
    peer.lastSeenMs = nowMs
    return peer
  }

  /** A goodbye, an expiry or a failed resolve removes a peer from the candidate list. */
  lost(fqdn: string): DiscoveredPeer | undefined {
    const peer = this.peers.get(fqdn)
    if (!peer) return undefined
    peer.state = 'lost'
    this.peers.delete(fqdn)
    return peer
  }

  /** Marks a peer ambiguous; ambiguous peers never auto-connect (DISC-039 rules 3 and 4). */
  markAmbiguous(fqdn: string): DiscoveredPeer | undefined {
    const peer = this.peers.get(fqdn)
    if (!peer) return undefined
    peer.ambiguous = true
    return peer
  }

  /** True when a peer may be connected without the user picking it explicitly (DISC-039 rule 4). */
  canAutoConnect(fqdn: string): boolean {
    const peer = this.peers.get(fqdn)
    return peer !== undefined && peer.state === 'resolved' && !peer.ambiguous
  }

  clear(): void {
    this.peers.clear()
    this.scanStartedAtMs = null
    this.emptyEmitted = false
  }
}
