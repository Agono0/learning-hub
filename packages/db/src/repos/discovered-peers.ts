/**
 * Learning HUB, discovered peers repository (migration 421, spec 26 DISC-001/DISC-005/DISC-010).
 *
 * Storage only. The scan, probe, cache and expiry state machines live in
 * `@learning-hub/core/discovery`; this keeps what a scan saw, so the Nearby sheet has something to
 * show after a restart and a diagnostics export has a record of what was on the network.
 *
 * Rules encoded here:
 * - A peer is keyed by service type and instance name: seeing the same peer again updates its row
 *   and keeps the first-seen time, so a row's age means something (DISC-005).
 * - `last_seen` moves only when the caller reports a live sighting; a cache read passes the time it
 *   already had, and nothing here invents a fresh one (DISC-005 rule 5).
 * - A lost peer keeps its row with state `lost` and is pruned later, so the UI can mark a stale row
 *   before it disappears (DISC-005 rule 4).
 * - Nothing here is trust. A row never authorizes a session and never feeds pairing (DISC-073 rule 3).
 */
import { and, asc, desc, eq, lt } from 'drizzle-orm'
import { getDb, type LearningHubDB } from '../client'
import { discoveredPeers, type DiscoveredPeerRow } from '../schema'

type Opts = { db?: LearningHubDB; now?: Date }

export type DiscoveredPeerState = 'found' | 'resolved' | 'lost'

export interface DiscoveredPeerInput {
  instanceName: string
  /** DNS-SD service type, e.g. `_learninghub-sync._tcp`. */
  serviceType: string
  /** Transport that saw the peer; `lan` when the caller does not say. */
  transport?: string
  host?: string | null
  port?: number | null
  /** The TXT record as a JSON string of key/value pairs. Kept as given when omitted. */
  txt?: string
  /** First sighting, epoch ms. Defaults to now on insert and is never overwritten. */
  firstSeen?: number
  /** Last live sighting, epoch ms. Defaults to now. */
  lastSeen?: number
  state?: DiscoveredPeerState
}

export interface ListDiscoveredPeersOptions extends Opts {
  includeLost?: boolean
}

/** Peers a scan has seen, most recently seen first. Lost rows are left out unless asked for. */
export function listDiscoveredPeers(opts: ListDiscoveredPeersOptions = {}): DiscoveredPeerRow[] {
  const db = opts.db ?? getDb()
  const rows = db
    .select()
    .from(discoveredPeers)
    .orderBy(desc(discoveredPeers.lastSeen), asc(discoveredPeers.id))
    .all()
  return opts.includeLost ? rows : rows.filter((row) => row.state !== 'lost')
}

export function getDiscoveredPeer(
  serviceType: string,
  instanceName: string,
  opts: Opts = {},
): DiscoveredPeerRow | undefined {
  const db = opts.db ?? getDb()
  return db
    .select()
    .from(discoveredPeers)
    .where(
      and(
        eq(discoveredPeers.serviceType, serviceType),
        eq(discoveredPeers.instanceName, instanceName),
      ),
    )
    .get()
}

/**
 * Record a sighting. Inserting keeps the caller's first-seen time; updating keeps the stored one and
 * only moves `last_seen` when the caller supplies a time. Idempotent for the same peer and state.
 */
export function upsertDiscoveredPeer(
  input: DiscoveredPeerInput,
  opts: Opts = {},
): DiscoveredPeerRow {
  const db = opts.db ?? getDb()
  const nowMs = (opts.now ?? new Date()).getTime()
  const prev = getDiscoveredPeer(input.serviceType, input.instanceName, { db })
  const transport = input.transport ?? 'lan'
  const lastSeen = input.lastSeen ?? nowMs

  if (!prev) {
    return db
      .insert(discoveredPeers)
      .values({
        instanceName: input.instanceName,
        serviceType: input.serviceType,
        transport,
        host: input.host ?? null,
        port: input.port ?? null,
        txt: input.txt ?? '{}',
        firstSeen: input.firstSeen ?? lastSeen,
        lastSeen,
        state: input.state ?? 'found',
      })
      .returning()
      .get()
  }

  return db
    .update(discoveredPeers)
    .set({
      transport,
      host: input.host === undefined ? prev.host : input.host,
      port: input.port === undefined ? prev.port : input.port,
      txt: input.txt ?? prev.txt,
      lastSeen,
      state: input.state ?? prev.state,
    })
    .where(eq(discoveredPeers.id, prev.id))
    .returning()
    .get()
}

/**
 * Mark a peer lost without deleting it: a goodbye, a TTL expiry or a scan that ended without it
 * (DISC-004 rule 3, DISC-005). Unknown peers are ignored, and the last-seen time stays as it was.
 */
export function markPeerLost(
  serviceType: string,
  instanceName: string,
  opts: Opts = {},
): DiscoveredPeerRow | undefined {
  const db = opts.db ?? getDb()
  const prev = getDiscoveredPeer(serviceType, instanceName, { db })
  if (!prev) return undefined
  if (prev.state === 'lost') return prev
  return db
    .update(discoveredPeers)
    .set({ state: 'lost' })
    .where(eq(discoveredPeers.id, prev.id))
    .returning()
    .get()
}

/** Drop lost rows last seen before the cutoff (epoch ms). Returns how many were removed. */
export function pruneLostPeers(cutoffMs: number, opts: Opts = {}): number {
  const db = opts.db ?? getDb()
  const removed = db
    .delete(discoveredPeers)
    .where(and(eq(discoveredPeers.state, 'lost'), lt(discoveredPeers.lastSeen, cutoffMs)))
    .returning()
    .all()
  return removed.length
}

/** Forget every peer: what turning discovery off, or leaving the network, has to do. */
export function clearDiscoveredPeers(opts: Opts = {}): number {
  const db = opts.db ?? getDb()
  return db.delete(discoveredPeers).returning().all().length
}
