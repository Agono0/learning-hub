/**
 * /api/nearby/session (spec 26-local-sync LSYN-002, LSYN-036/037).
 *
 * A sync session is one bounded exchange with one paired device. This route owns the session
 * lifecycle on the server: one active session per peer (`already_active` on a duplicate,
 * LSYN-002 rule 6), a cancel that stops the session immediately and records it (LSYN-002
 * acceptance), and a read model for the progress UI.
 *
 * Sessions live in memory while the LAN transport driver lands (slice 3): a restart ends
 * in-flight sessions rather than resuming them. Every terminal session still produces exactly
 * one record through the core `SyncSession` state machine; the records are kept in a small
 * in-memory ring here and persistence to the `sync_sessions` table arrives with migration
 * 220. A completed session marks the peer's last sync time right away.
 *
 * GET                                    active session snapshots plus recent session records.
 * POST { action: 'start', pairId, role?, transport? }
 *                                        starts a session with a paired, not-revoked device.
 * POST { action: 'serve', pairId, instanceName? }
 *                                        hosts a session: binds a listener on a port the OS grants,
 *                                        advertises it, and answers only this pair's derived proof.
 * POST { action: 'run', pairId, host, port }
 *                                        runs a guest session against the peer's listener: manifest,
 *                                        chunks, merge, and `done` with the merge counts. The
 *                                        session id and proof come from the pair key, so neither
 *                                        travels. Only local-network hosts are dialed.
 * POST { action: 'stop', sessionId }     stops a hosted session and stops advertising it.
 * POST { action: 'cancel', sessionId }   cancels the session; safe to repeat while it is
 *                                        still on screen (idempotent on a terminal session).
 */
import { z } from 'zod'
import {
  LanSessionServer,
  SessionRegistry,
  SyncSession,
  negotiateProtocol,
  peerLabel,
} from '@learning-hub/core'
import type {
  LocalSyncSessionEvent,
  SessionRecorder,
  SessionSummary,
  SyncSessionRecord,
} from '@learning-hub/core'
import {
  backupAll,
  createMergeBackupExecutor,
  syncSessionsRepo,
  trustedPeersRepo,
} from '@learning-hub/db'
import { createLanBridge, type LanBridge } from '@/server/nearby/lan-bridge'
import {
  createHostSession,
  runGuestSession,
  type ChunkCache,
  type HostSession,
  type ObservedConflict,
} from '@/server/nearby/session-runner'
import { pairProofFor } from '@/server/nearby/pair-keys'
import { recordSessionConflicts } from '@/server/nearby/conflict-records'
import { lastAddressForDevice, type PeerAddress } from '@/server/nearby/peer-address'
import { recordMergedChangeSet } from '@/server/nearby/event-stream'
import { discoveryService } from '@/server/nearby/discovery-singleton'
import { ApiError, jsonError, readJson, withRoute } from '@/lib/api'
import { requirePrincipal } from '../access'

/** One active session per peer; the core registry refuses duplicates (LSYN-002 rule 6). */
const registry = new SessionRegistry()

/**
 * Sessions by id for cancel and snapshots. Terminal sessions stay for a short grace so the
 * UI's next poll still sees the final state, then they are pruned.
 */
const sessionsById = new Map<string, SyncSession>()
const TERMINAL_SESSION_GRACE_MS = 10 * 60_000

/** How much history the sheet reads back, and how long records are kept. */
const RECENT_RECORDS_LIMIT = 50
const RECORD_RETENTION_MS = 30 * 24 * 60 * 60_000

/** Completion counts from the `done` event, kept for the success notice (LSYN-037 rule 1). */
const doneSummaries = new Map<string, SessionSummary>()

function labelFor(pairId: string): string {
  const peer = trustedPeersRepo.getTrustedPeer(pairId)
  return peer ? peerLabel(peer) : pairId
}

interface PresentedRecord extends SyncSessionRecord {
  peerLabel: string
  summary?: SessionSummary
}

/** Terminal records, newest first, from the `sync_sessions` table (migration 423). */
function recentRecords(): PresentedRecord[] {
  syncSessionsRepo.pruneSyncSessions({ before: Date.now() - RECORD_RETENTION_MS })
  return syncSessionsRepo.listSyncSessions({ limit: RECENT_RECORDS_LIMIT }).map((row) => ({
    id: row.id,
    peerId: row.peerId,
    transport: row.transport,
    role: row.role,
    state: row.state,
    startedAt: row.startedAt,
    endedAt: row.endedAt,
    bytesIn: row.bytesIn,
    bytesOut: row.bytesOut,
    lastAckedChunk: row.lastAckedChunk,
    lastError: row.lastErrorCode
      ? {
          code: row.lastErrorCode as NonNullable<SyncSessionRecord['lastError']>['code'],
          message: row.lastErrorMessage ?? undefined,
        }
      : null,
    peerLabel: labelFor(row.peerId),
    summary:
      row.state === 'done'
        ? {
            inserted: row.inserted,
            updated: row.updated,
            tombstoned: row.tombstoned,
            cardsToReplay: row.cardsToReplay,
            bytesIn: row.bytesIn,
            bytesOut: row.bytesOut,
          }
        : undefined,
  }))
}

const recorder: SessionRecorder = {
  record(entry) {
    if (entry.state === 'done') {
      // A finished sync updates the device list's "last synced" line immediately.
      trustedPeersRepo.markPeerSynced(entry.peerId, entry.endedAt)
    }
    // One row per terminal session, so the history outlives this process (LSYN-002 rule 2).
    const summary = doneSummaries.get(entry.id)
    syncSessionsRepo.recordSyncSession({
      id: entry.id,
      peerId: entry.peerId,
      transport: entry.transport,
      role: entry.role,
      state: entry.state,
      startedAt: entry.startedAt,
      endedAt: entry.endedAt,
      bytesIn: entry.bytesIn,
      bytesOut: entry.bytesOut,
      lastAckedChunk: entry.lastAckedChunk,
      lastErrorCode: entry.lastError?.code ?? null,
      lastErrorMessage: entry.lastError?.message ?? null,
      inserted: summary?.inserted ?? 0,
      updated: summary?.updated ?? 0,
      tombstoned: summary?.tombstoned ?? 0,
      cardsToReplay: summary?.cardsToReplay ?? 0,
    })
  },
}

function track(session: SyncSession): void {
  sessionsById.set(session.id, session)
  session.onEvent((event: LocalSyncSessionEvent) => {
    if (event.type === 'done') doneSummaries.set(session.id, event.summary)
    if (event.type === 'state_change' && (event.state === 'done' || event.state === 'failed')) {
      // The grace window is enforced on read; nothing to do here beyond keeping the reference.
    }
  })
}

function pruneTerminal(now: number): void {
  for (const [id, session] of sessionsById) {
    const endedAt = session.snapshot().endedAt
    if (session.isTerminal && endedAt !== null && endedAt + TERMINAL_SESSION_GRACE_MS < now) {
      sessionsById.delete(id)
      doneSummaries.delete(id)
    }
  }
}

function present(session: SyncSession) {
  const snapshot = session.snapshot()
  return {
    ...snapshot,
    pairId: snapshot.peerId,
    peerLabel: labelFor(snapshot.peerId),
  }
}

function activeSessions() {
  return [...sessionsById.values()].filter((session) => !session.isTerminal).map(present)
}

const startSchema = z.object({
  action: z.literal('start'),
  pairId: z.string().min(1).max(64),
  /** Who drives this exchange; the initiating device is the host by default (LSYN-002 rule 3). */
  role: z.enum(['host', 'guest']).default('host'),
  transport: z.string().min(1).max(32).default('lan'),
})

const cancelSchema = z.object({
  action: z.literal('cancel'),
  sessionId: z.string().min(1).max(64),
})

const runSchema = z.object({
  action: z.literal('run'),
  pairId: z.string().min(1).max(64),
  /** Optional: without an address the route uses the one this device last saw for the peer. */
  host: z.string().min(1).max(64).optional(),
  port: z.number().int().min(1024).max(65535).optional(),
})

const serveSchema = z.object({
  action: z.literal('serve'),
  pairId: z.string().min(1).max(64),
  instanceName: z.string().max(30).default('this device'),
})

const stopSchema = z.object({
  action: z.literal('stop'),
  sessionId: z.string().min(1).max(64),
})

const bodySchema = z.discriminatedUnion('action', [
  startSchema,
  runSchema,
  serveSchema,
  stopSchema,
  cancelSchema,
])

/**
 * Chunks this device already verified for a peer whose last transfer broke (LSYN-004 rule 4). The
 * next run against the same device asks only for what is missing. In memory on purpose: a restart
 * loses the cache and the transfer simply starts over, which is always correct.
 */
const resumeCaches = new Map<string, { cache: ChunkCache; at: number }>()

/** A resume cache that has sat this long is dropped: the peer may have changed since. */
const RESUME_CACHE_TTL_MS = 10 * 60_000

function pruneResumeCaches(now: number): void {
  for (const [pairId, entry] of resumeCaches) {
    if (now - entry.at > RESUME_CACHE_TTL_MS) resumeCaches.delete(pairId)
  }
}

/** Hosted sessions by id: the listener, the bridge, the handlers and the port it took. */
const serving = new Map<
  string,
  { bridge: LanBridge; server: LanSessionServer; host: HostSession; port: number; peerId: string }
>()

/**
 * Tears a hosted session down in the order the spec asks for (DISC-004 rule 2, LSYN-017 rule 5):
 * goodbye first, then the listener, then the port stays out of circulation. Idempotent, so the
 * session's own end and an explicit stop cannot close the same listener twice.
 */
function closeHosted(sessionId: string): boolean {
  const entry = serving.get(sessionId)
  if (!entry) return false
  serving.delete(sessionId)
  discoveryService.stopServing()
  entry.server.stop()
  void entry.bridge.close()
  return true
}

/** What the sheet shows while this device is hosting: which device, and on what port. */
function hostingView() {
  return [...serving.entries()].map(([sessionId, entry]) => ({
    sessionId,
    peerId: entry.peerId,
    peerLabel: labelFor(entry.peerId),
    port: entry.port,
  }))
}

/** The protocol versions this build speaks (DISC-054). A range, so a newer peer can still agree. */
const LOCAL_PROTOCOL_RANGE = { min: 1, max: 1 } as const

/** A session dials the local network only (DISC-009): loopback, RFC 1918 or link-local. */
function isLocalNetworkHost(host: string): boolean {
  if (host === 'localhost') return true
  const m = /^(\d{1,3})\.(\d{1,3})\.(\d{1,3})\.(\d{1,3})$/.exec(host)
  if (!m) return false
  const [a, b] = [Number(m[1]), Number(m[2])]
  return (
    a === 127 ||
    a === 10 ||
    (a === 172 && b >= 16 && b <= 31) ||
    (a === 192 && b === 168) ||
    (a === 169 && b === 254)
  )
}

export const GET = withRoute(async (req: Request) => {
  requirePrincipal(req)
  pruneTerminal(Date.now())
  return Response.json({
    ok: true,
    sessions: activeSessions(),
    hosting: hostingView(),
    records: recentRecords(),
  })
})

export const POST = withRoute(async (req: Request) => {
  requirePrincipal(req)
  const body = await readJson(req, bodySchema)
  pruneTerminal(Date.now())

  if (body.action === 'start') {
    const peer = trustedPeersRepo.getTrustedPeer(body.pairId)
    if (!peer) throw new ApiError(404, 'no such paired device')
    if (peer.revokedAt !== null) {
      return jsonError(
        422,
        'the pairing with this device was revoked',
        { pairId: body.pairId },
        'peer_revoked',
      )
    }
    const session = new SyncSession({
      id: crypto.randomUUID(),
      peerId: peer.pairId,
      transport: body.transport,
      role: body.role,
      recorder,
    })
    const started = registry.tryStart(session)
    if (!started.ok) {
      // LSYN-002 rule 6: a duplicate session is refused, never queued.
      return jsonError(
        409,
        'a sync session with this device is already active',
        { pairId: body.pairId },
        started.code,
      )
    }
    track(session)
    return Response.json({ ok: true, session: present(session) })
  }

  if (body.action === 'stop') {
    if (!closeHosted(body.sessionId)) throw new ApiError(404, 'no hosted session with that id')
    const stopped = sessionsById.get(body.sessionId)
    if (stopped && !stopped.isTerminal) stopped.cancel()
    return Response.json({ ok: true, session: stopped ? present(stopped) : null })
  }

  if (body.action === 'run') {
    const peer = trustedPeersRepo.getTrustedPeer(body.pairId)
    if (!peer) throw new ApiError(404, 'no such paired device')
    if (peer.revokedAt !== null) {
      return jsonError(
        422,
        'the pairing with this device was revoked',
        { pairId: body.pairId },
        'peer_revoked',
      )
    }
    const address: PeerAddress | null =
      body.host && body.port
        ? { host: body.host, port: body.port, source: 'given' }
        : lastAddressForDevice(peer.deviceId)
    if (!address) {
      // No scan has ever seen this device: say so plainly instead of dialing nothing.
      return jsonError(
        409,
        'this device has no address for that one yet; open the sheet and scan once, or start a session on the other device',
        { pairId: body.pairId },
        'peer_address_unknown',
      )
    }
    if (!isLocalNetworkHost(address.host)) {
      throw new ApiError(422, 'host is not on the local network')
    }
    // Version first, before a byte moves (DISC-054): an older peer would otherwise fail deep in
    // the manifest with an error that tells nobody which side is behind.
    if (address.version !== undefined) {
      const negotiation = negotiateProtocol(LOCAL_PROTOCOL_RANGE, address.version)
      if (!negotiation.ok) {
        return jsonError(
          409,
          negotiation.behind === 'remote'
            ? 'that device runs an older version; update it to sync'
            : 'this device runs an older version than that one; update this app to sync',
          { pairId: body.pairId, behind: negotiation.behind, version: address.version },
          'version_mismatch',
        )
      }
    }
    const proof = pairProofFor(body.pairId)
    if (!proof) {
      // Honest answer: this process does not hold the pair key (a restart forgets it), and a
      // proof cannot be invented without it.
      return jsonError(
        409,
        'this device does not hold the pair key for that device; pair again',
        { pairId: body.pairId },
        'pair_key_unavailable',
      )
    }
    const session = new SyncSession({
      id: proof.sessionId,
      peerId: peer.pairId,
      transport: 'lan',
      role: 'guest',
      recorder,
    })
    const started = registry.tryStart(session)
    if (!started.ok) {
      return jsonError(
        409,
        'a sync session with this device is already active',
        { pairId: body.pairId },
        started.code,
      )
    }
    track(session)
    const conflicts: ObservedConflict[] = []
    const nowMs = Date.now()
    pruneResumeCaches(nowMs)
    const resume = resumeCaches.get(peer.pairId)?.cache ?? new Map<string, Uint8Array>()
    const result = await runGuestSession({
      session,
      resume,
      endpoint: {
        host: address.host,
        port: address.port,
        sessionId: proof.sessionId,
        token: proof.token,
      },
      executor: createMergeBackupExecutor(undefined, { onConflict: (c) => conflicts.push(c) }),
      localChangeSet: backupAll(),
      observedConflicts: () => conflicts,
      onMerged: (changeSet) => {
        recordMergedChangeSet({ changeSet, peerId: peer.pairId, at: Date.now() })
      },
    })
    // Keep what the merge surfaced (LSYN-033): the response is a moment, the record is the point.
    if (conflicts.length > 0) {
      recordSessionConflicts({
        conflicts,
        sessionId: proof.sessionId,
        peerId: peer.pairId,
        at: Date.now(),
      })
    }
    if (result.ok) resumeCaches.delete(peer.pairId)
    else resumeCaches.set(peer.pairId, { cache: resume, at: nowMs })
    return Response.json({
      ok: result.ok,
      resumedChunks: result.resumedChunks ?? 0,
      session: present(session),
      counts: result.counts,
      surfaced: result.surfaced ?? [],
      error: result.error ?? null,
      eventsError: result.eventsError ?? null,
      address: { host: address.host, port: address.port, source: address.source },
    })
  }

  if (body.action === 'serve') {
    const peer = trustedPeersRepo.getTrustedPeer(body.pairId)
    if (!peer) throw new ApiError(404, 'no such paired device')
    if (peer.revokedAt !== null) {
      return jsonError(
        422,
        'the pairing with this device was revoked',
        { pairId: body.pairId },
        'peer_revoked',
      )
    }
    const proof = pairProofFor(body.pairId)
    if (!proof) {
      return jsonError(
        409,
        'this device does not hold the pair key for that device; pair again',
        { pairId: body.pairId },
        'pair_key_unavailable',
      )
    }
    const session = new SyncSession({
      id: proof.sessionId,
      peerId: peer.pairId,
      transport: 'lan',
      role: 'host',
      recorder,
    })
    const started = registry.tryStart(session)
    if (!started.ok) {
      return jsonError(
        409,
        'a sync session with this device is already active',
        { pairId: body.pairId },
        started.code,
      )
    }
    track(session)
    const host = createHostSession({
      session,
      changeSet: backupAll(),
      executor: createMergeBackupExecutor(),
      // The host side records what it merged too, so a listener on this device sees both directions.
      onMerged: (changeSet) => {
        recordMergedChangeSet({ changeSet, peerId: peer.pairId, at: Date.now() })
      },
    })
    const held: { server?: LanSessionServer } = {}
    const bridge = createLanBridge((connection) => held.server!.handleConnection(connection))
    const port = await bridge.listen()
    const server = new LanSessionServer({
      sessionId: proof.sessionId,
      sessionToken: proof.token,
      handlers: host.handlers,
      binder: bridge.binder,
    })
    held.server = server
    server.start()
    serving.set(proof.sessionId, {
      bridge,
      server,
      host,
      port,
      peerId: peer.pairId,
    })
    // The session's own end closes the listener: a host that answered one exchange must not keep
    // a port open afterwards (LSYN-017 rule 5).
    session.onEvent((event) => {
      if (event.type === 'state_change' && (event.state === 'done' || event.state === 'failed')) {
        // The terminal event fires inside the handler that is still answering the peer, so the
        // listener closes on the next turn of the loop: closing here would kill the response the
        // peer is waiting for.
        setImmediate(() => closeHosted(proof.sessionId))
      }
    })
    // Bind first, advertise second: the SRV record can only carry a port that answers
    // (DISC-009 rule 5).
    const discovery = discoveryService.serveOn(port, body.instanceName)
    return Response.json({ ok: true, session: present(session), port, discovery })
  }

  const session = sessionsById.get(body.sessionId)
  if (!session) throw new ApiError(404, 'session not found or already closed')

  if (!session.isTerminal) session.cancel()
  return Response.json({ ok: true, session: present(session) })
})
