/**
 * /api/nearby/session (spec 26-local-sync LSYN-002, LSYN-036/037).
 *
 * A sync session is one bounded exchange with one paired device. This route owns the session
 * lifecycle on the server: one active session per peer (`already_active` on a duplicate,
 * LSYN-002 rule 6), a cancel that stops the session immediately and records it (LSYN-002
 * acceptance), and a read model for the progress UI.
 *
 * Admission and execution are separate on purpose. `start` is the only way a session gets a slot:
 * it passes the per-peer limiter, takes a place in the queue and the registry, and a freed slot
 * starts the next waiting peer. `run` and `serve` do not admit anything; they execute a session
 * that `start` already admitted, as its guest side (dial the peer's listener) or its host side
 * (bind a listener and answer the peer). Both go through the same driver in
 * `@/server/nearby/session-runner` over a real socket, with the session proof derived from the
 * pair key so no token travels. Sessions live in memory: a restart ends in-flight sessions and
 * forgets the pair keys, so a device pairs again. Every terminal session still produces exactly
 * one record through the core `SyncSession` state machine; the records are kept in a small
 * in-memory ring here and persistence to the `sync_sessions` table arrives with migration
 * 220. A completed session marks the peer's last sync time right away. A session that ends
 * for any reason also closes the listener it was hosting.
 *
 * GET                                    active session snapshots plus recent session records.
 * POST { action: 'start', pairId, role?, transport? }
 *                                        starts a session with a paired, not-revoked device.
 * POST { action: 'run', sessionId, host?, port? }
 *                                        runs a started guest session against the peer's listener:
 *                                        manifest, chunks, merge, and `done` with the merge counts.
 *                                        Without host and port the route falls back to the last
 *                                        address a scan stored for the peer, and answers 409
 *                                        peer_address_unknown when there is none. Only loopback
 *                                        and private-network hosts are dialed. The
 *                                        proof comes from the pair key, so neither it nor the wire
 *                                        session id travels in the request.
 * POST { action: 'serve', sessionId }    hosts a started host session: binds a listener on a port
 *                                        the OS grants and answers only this pair's derived proof.
 *                                        Returns the port. Advertising that port on the network is
 *                                        the discovery service's job and is not done here.
 * POST { action: 'cancel', sessionId }   cancels the session; safe to repeat while it is
 *                                        still on screen (idempotent on a terminal session).
 */
import { z } from 'zod'
import {
  LanSessionServer,
  PeerSessionLimiter,
  SessionQueue,
  SessionRegistry,
  SyncSession,
  peerLabel,
} from '@learning-hub/core'
import type {
  LocalSyncSessionEvent,
  SessionRecorder,
  SessionSummary,
  SyncSessionRecord,
} from '@learning-hub/core'
import { createMergeBackupExecutor, backupAll, trustedPeersRepo } from '@learning-hub/db'
import { createLanBridge, type LanBridge } from '@/server/nearby/lan-bridge'
import {
  createHostSession,
  runGuestSession,
  type ObservedConflict,
} from '@/server/nearby/session-runner'
import { pairProofFor } from '@/server/nearby/pair-keys'
import { lastAddressForDevice } from '@/server/nearby/peer-address'
import { ApiError, jsonError, readJson, withRoute } from '@/lib/api'
import { requirePrincipal } from '../access'

/** One active session per peer; the core registry refuses duplicates (LSYN-002 rule 6). */
const registry = new SessionRegistry()

/**
 * Sessions waiting for a slot (LSYN-050). The queue caps how many run at once and keeps the rest
 * in class order, so a third device asks to sync and is told its place instead of being refused
 * outright. A duplicate with a peer that is already running is still refused, never queued
 * (LSYN-002 rule 6).
 */
const queue = new SessionQueue()

/**
 * Per-peer timing limits (LSYN-061). They bind callers that are not the person pressing sync:
 * a manual request overrides the completion interval, an automatic one does not.
 */
const limiter = new PeerSessionLimiter()

/** What a queued peer asked for, so its session starts with the same shape when a slot frees. */
const pendingRequests = new Map<string, { transport: string; role: 'host' | 'guest' }>()

/**
 * Sessions by id for cancel and snapshots. Terminal sessions stay for a short grace so the
 * UI's next poll still sees the final state, then they are pruned.
 */
const sessionsById = new Map<string, SyncSession>()
const TERMINAL_SESSION_GRACE_MS = 10 * 60_000

/**
 * Terminal records, newest first. The `sync_sessions` table (migration 220) replaces this
 * ring; the read shape below already matches the row shape so the UI does not change.
 */
const recentRecords: PresentedRecord[] = []
const RECENT_RECORDS_LIMIT = 50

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

const recorder: SessionRecorder = {
  record(entry) {
    if (entry.state === 'done') {
      // A finished sync updates the device list's "last synced" line immediately.
      trustedPeersRepo.markPeerSynced(entry.peerId, entry.endedAt)
      queue.complete(entry.peerId)
      limiter.complete(entry.peerId, entry.endedAt)
    } else if (entry.lastError?.code === 'cancelled') {
      // The person on this device cancelled: no cooldown, they may start again right away.
      queue.complete(entry.peerId)
      limiter.complete(entry.peerId, entry.endedAt)
    } else {
      // A failed session makes the peer sit out the cooldown (LSYN-052 rule 3, LSYN-061 rule 2).
      queue.fail(entry.peerId, entry.endedAt)
      limiter.fail(entry.peerId, entry.endedAt)
    }
    const presented: PresentedRecord = { ...entry, peerLabel: labelFor(entry.peerId) }
    const summary = doneSummaries.get(entry.id)
    if (summary) presented.summary = summary
    recentRecords.unshift(presented)
    if (recentRecords.length > RECENT_RECORDS_LIMIT) recentRecords.pop()
    // The session is over, so the listener it hosted goes with it.
    void stopServing(entry.id)
    // A slot just freed: the next waiting peer starts without another request from its device.
    startNextQueued(entry.endedAt)
  },
}

/** Opens a session for a peer the queue just released, or drops the entry when it cannot run. */
function startNextQueued(now: number): void {
  for (;;) {
    const nextUp = queue.next(now)
    if (!nextUp) return
    const peer = trustedPeersRepo.getTrustedPeer(nextUp.peerId)
    const requested = pendingRequests.get(nextUp.peerId)
    pendingRequests.delete(nextUp.peerId)
    if (!peer || peer.revokedAt !== null || !requested) {
      queue.complete(nextUp.peerId)
      continue
    }
    const session = new SyncSession({
      id: crypto.randomUUID(),
      peerId: nextUp.peerId,
      transport: requested.transport,
      role: requested.role,
      recorder,
    })
    const started = registry.tryStart(session)
    if (!started.ok) {
      queue.complete(nextUp.peerId)
      continue
    }
    track(session)
    limiter.begin(nextUp.peerId)
    return
  }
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
  /** The person pressing sync on this device; an automatic caller leaves this false (LSYN-061). */
  manual: z.boolean().default(true),
})

const cancelSchema = z.object({
  action: z.literal('cancel'),
  sessionId: z.string().min(1).max(64),
})

const runSchema = z.object({
  action: z.literal('run'),
  sessionId: z.string().min(1).max(64),
  /** Where the host answers, as the guest learned it from discovery. Both or neither. */
  host: z.string().min(1).max(64).optional(),
  port: z.number().int().min(1024).max(65535).optional(),
})

const serveSchema = z.object({
  action: z.literal('serve'),
  sessionId: z.string().min(1).max(64),
})

const bodySchema = z.discriminatedUnion('action', [
  startSchema,
  runSchema,
  serveSchema,
  cancelSchema,
])

/** Listeners this process is hosting, by the session that owns each one. */
const serving = new Map<string, { bridge: LanBridge; server: LanSessionServer }>()

/** Stops the listener a session was hosting, if it had one. Safe to call twice. */
async function stopServing(sessionId: string): Promise<void> {
  const hosted = serving.get(sessionId)
  if (!hosted) return
  serving.delete(sessionId)
  hosted.server.stop()
  await hosted.bridge.close()
}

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
    records: recentRecords,
    queue: {
      running: queue.running(),
      waiting: queue.waitingPeers().map((entry) => ({
        pairId: entry.peerId,
        position: queue.positionOf(entry.peerId),
      })),
    },
  })
})

export const POST = withRoute(async (req: Request) => {
  requirePrincipal(req)
  const body = await readJson(req, bodySchema)
  const now = Date.now()
  pruneTerminal(now)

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
    // LSYN-061: a caller that is not the person pressing sync obeys this peer's timing limits.
    const verdict = limiter.canStart(body.pairId, now, { manual: body.manual })
    if (!verdict.allowed && verdict.reason !== 'session_active') {
      return jsonError(
        429,
        'that device cannot start a session with this one yet',
        { pairId: body.pairId, reason: verdict.reason, retryAfterMs: verdict.retryAfterMs },
        verdict.reason,
      )
    }

    // LSYN-050: take a place in the queue; the cap decides whether this one runs now.
    const enqueued = queue.enqueue(
      {
        peerId: body.pairId,
        queueClass: 'manual',
        direction: 'outgoing',
        requestedAt: now,
        lastSuccessAt: peer.lastSyncAt,
      },
      now,
    )
    if (!enqueued.queued) {
      return jsonError(
        429,
        'that device is cooling down after a failed sync',
        { pairId: body.pairId, retryAfterMs: enqueued.retryAfterMs },
        'cooldown',
      )
    }
    if (enqueued.joinedRunning) {
      // LSYN-002 rule 6: a duplicate session is refused, never queued.
      return jsonError(
        409,
        'a sync session with this device is already active',
        { pairId: body.pairId },
        'already_active',
      )
    }

    const nextUp = queue.next(now)
    if (!nextUp || nextUp.peerId !== body.pairId) {
      pendingRequests.set(body.pairId, { transport: body.transport, role: body.role })
      return Response.json(
        {
          ok: true,
          queued: true,
          position: queue.positionOf(body.pairId) ?? enqueued.position,
          session: null,
        },
        { status: 202 },
      )
    }

    pendingRequests.delete(body.pairId)
    const session = new SyncSession({
      id: crypto.randomUUID(),
      peerId: peer.pairId,
      transport: body.transport,
      role: body.role,
      recorder,
    })
    const started = registry.tryStart(session)
    if (!started.ok) {
      queue.complete(body.pairId)
      return jsonError(
        409,
        'a sync session with this device is already active',
        { pairId: body.pairId },
        started.code,
      )
    }
    track(session)
    limiter.begin(body.pairId)
    return Response.json({ ok: true, queued: false, session: present(session) })
  }

  const session = sessionsById.get(body.sessionId)
  if (!session) throw new ApiError(404, 'session not found or already closed')

  if (body.action === 'run') {
    if (session.isTerminal) throw new ApiError(409, 'session already finished')
    if (session.role !== 'guest') throw new ApiError(422, 'only a guest session dials a peer')
    const peerRow = trustedPeersRepo.getTrustedPeer(session.snapshot().peerId)
    const address =
      body.host && body.port
        ? { host: body.host, port: body.port }
        : peerRow
          ? lastAddressForDevice(peerRow.deviceId)
          : null
    if (!address) {
      // Same class of answer as pair_key_unavailable: this process cannot reach that device yet.
      return jsonError(
        409,
        'this device has no address for that one yet; the host announces its port through discovery',
        { pairId: session.snapshot().peerId },
        'peer_address_unknown',
      )
    }
    if (!isLocalNetworkHost(address.host)) throw new ApiError(422, 'host is not on the local network')
    const proof = pairProofFor(session.snapshot().peerId)
    if (!proof) {
      // This process does not hold the pair key (a restart forgets it); a proof cannot be
      // invented without it, so the device has to pair again.
      return jsonError(
        409,
        'this device does not hold the pair key for that device; pair again',
        { pairId: session.snapshot().peerId },
        'pair_key_unavailable',
      )
    }
    const conflicts: ObservedConflict[] = []
    const result = await runGuestSession({
      session,
      endpoint: { host: address.host, port: address.port, sessionId: proof.sessionId, token: proof.token },
      executor: createMergeBackupExecutor(undefined, { onConflict: (c) => conflicts.push(c) }),
      localChangeSet: backupAll(),
      observedConflicts: () => conflicts,
    })
    return Response.json({
      ok: result.ok,
      session: present(session),
      counts: result.counts,
      surfaced: result.surfaced ?? [],
      error: result.error ?? null,
    })
  }

  if (body.action === 'serve') {
    if (session.isTerminal) throw new ApiError(409, 'session already finished')
    if (session.role !== 'host') throw new ApiError(422, 'only a host session serves a peer')
    if (serving.has(session.id)) throw new ApiError(409, 'this session is already being served')
    const proof = pairProofFor(session.snapshot().peerId)
    if (!proof) {
      return jsonError(
        409,
        'this device does not hold the pair key for that device; pair again',
        { pairId: session.snapshot().peerId },
        'pair_key_unavailable',
      )
    }
    const host = createHostSession({
      session,
      changeSet: backupAll(),
      executor: createMergeBackupExecutor(),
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
    serving.set(session.id, { bridge, server })
    return Response.json({ ok: true, session: present(session), port })
  }

  // cancel: stops whatever was started, frees the slot (the recorder starts the next peer).
  await stopServing(session.id)
  if (!session.isTerminal) session.cancel()
  return Response.json({ ok: true, session: present(session) })
})
