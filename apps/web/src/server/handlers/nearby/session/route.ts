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
import { LanSessionServer } from '@learning-hub/core/local-sync/lan-server'
import { SessionAdmission } from '@learning-hub/core/local-sync/session-admission'
import { negotiateProtocol } from '@learning-hub/core/local-sync/protocol-version'
import { peerLabel } from '@learning-hub/core/local-sync/trust'
import { createStaleSweeper, type StaleSweeper } from '@learning-hub/core/local-sync/stale-sweep'
import { SyncHealthMetrics } from '@learning-hub/core/local-sync/metrics'
import {
  outcomeForFailure,
  outcomeForSuccess,
  type SyncOutcome,
} from '@learning-hub/core/local-sync/outcome'
import { type SessionSummary, type SyncSessionRecord } from '@learning-hub/core/local-sync/session'
import { backupAll } from '@learning-hub/db/backup'
import { createMergeBackupExecutor } from '@learning-hub/db/local-sync-merge'
import * as syncSessionsRepo from '@learning-hub/db/repos/sync-sessions'
import * as trustedPeersRepo from '@learning-hub/db/repos/trusted-peers'
import { createHostedLanBridge, type HostedLanBridge } from '@/server/nearby/lan-bridge-factory'
import {
  createHostSession,
  runGuestSession,
  type ChunkCache,
  type ObservedConflict,
} from '@/server/nearby/session-runner'
import { pairProofFor } from '@/server/nearby/pair-keys'
import { lastAddressForDevice } from '@/server/nearby/peer-address'
import { recordMergedChangeSet } from '@/server/nearby/event-stream'
import { recordSessionConflicts } from '@/server/nearby/conflict-records'
import { ApiError, jsonError, readJson, withRoute } from '@/lib/api'
import { requireSessionOnly } from '@/server/handlers/api-keys/_session'
import { requireOwnerPrincipal } from '../access'

export const access = {
  public: false,
  scope: 'actor',
  capabilities: ['content.edit', 'content.read'],
} as const

/** The protocol versions this build speaks (DISC-054). A range, so a newer peer can still agree. */
const LOCAL_PROTOCOL_RANGE = { min: 1, max: 1 } as const

function labelFor(pairId: string): string {
  const peer = trustedPeersRepo.getTrustedPeer(pairId)
  return peer ? peerLabel(peer) : pairId
}

/** How much history the sheet reads back, and how long records are kept. */
const RECENT_RECORDS_LIMIT = 50
const RECORD_RETENTION_MS = 30 * 24 * 60 * 60_000

/**
 * Sync health, one row per device per day, and the outcome of each recent session (LSYN-041,
 * LSYN-037). Both live in this process on purpose: a rollup row names a device by slot and carries
 * no name, address, key or pairing id, and the outcome is a set of message keys and counts. A
 * restart loses the counts for this process, never a person's data, and the session records
 * themselves are still in `sync_sessions`.
 */
const syncHealth = new SyncHealthMetrics()
const recentOutcomes = new Map<string, SyncOutcome>()
const RECENT_OUTCOME_LIMIT = 50

/** Keeps the newest outcomes only, so a long-lived process cannot grow this map without a bound. */
function rememberOutcome(id: string, outcome: SyncOutcome): void {
  recentOutcomes.delete(id)
  recentOutcomes.set(id, outcome)
  while (recentOutcomes.size > RECENT_OUTCOME_LIMIT) {
    const oldest = recentOutcomes.keys().next()
    if (oldest.done) break
    recentOutcomes.delete(oldest.value)
  }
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

/**
 * Admission lives in core (`SessionAdmission`: registry, queue, limiter, records) so the desktop
 * webview shares the same single path. This route only supplies the paired-device store and
 * closes the listener a session hosted when it ends.
 */
const admission = new SessionAdmission({
  peers: {
    getPeer: (pairId) => {
      const peer = trustedPeersRepo.getTrustedPeer(pairId)
      return peer
        ? { pairId: peer.pairId, revokedAt: peer.revokedAt, lastSyncAt: peer.lastSyncAt }
        : null
    },
    markSynced: (pairId, at) => {
      trustedPeersRepo.markPeerSynced(pairId, at)
    },
    label: labelFor,
  },
  onSessionEnded: (sessionId) => {
    void stopServing(sessionId)
  },
  // One row per terminal session, so the history outlives this process (LSYN-002 rule 2).
  onRecord: (entry, summary) => {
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

    // The health rollup and the words the sheet shows when the session ends (LSYN-041, LSYN-037).
    const endedAt = entry.endedAt ?? Date.now()
    syncHealth.record({
      peerKey: entry.peerId,
      at: endedAt,
      ok: entry.state === 'done',
      ...(entry.lastError ? { code: entry.lastError.code } : {}),
      bytesIn: entry.bytesIn,
      bytesOut: entry.bytesOut,
      durationMs: Math.max(0, endedAt - entry.startedAt),
    })
    rememberOutcome(
      entry.id,
      entry.state === 'done'
        ? outcomeForSuccess(
            summary ?? {
              inserted: 0,
              updated: 0,
              tombstoned: 0,
              cardsToReplay: 0,
              bytesIn: entry.bytesIn,
              bytesOut: entry.bytesOut,
            },
          )
        : outcomeForFailure(entry.lastError?.code ?? 'abandoned'),
    )
  },
})

/**
 * Prune on a timer, not only when a request happens to arrive (LSYN-004 rule 5).
 *
 * `admission.prune` already runs on the reads below, but a session that ends while nobody is polling
 * keeps its summary and its record in this process until someone asks. A device that pairs and walks
 * away should not leave that behind, so the sweep runs on its own interval. `createStaleSweeper`
 * owns the timer and swallows a failing sweep, so a broken registry cannot take the route down.
 *
 * One sweeper per process: Next evaluates a route module more than once in development, and two
 * intervals over the same admission would only duplicate the work.
 */
const sweeperHost = globalThis as { __lhNearbyStaleSweeper?: StaleSweeper }
if (!sweeperHost.__lhNearbyStaleSweeper) {
  const sweeper = createStaleSweeper({
    registry: {
      sweepStale: (now) => {
        admission.prune(now ?? Date.now())
        return 0
      },
    },
    intervalMs: 60_000,
    onError: () => {
      // A failed sweep is retried on the next interval; it never fails a request.
    },
  })
  sweeper.start()
  sweeperHost.__lhNearbyStaleSweeper = sweeper
}

const REFUSAL_STATUS = {
  no_such_peer: 404,
  peer_revoked: 422,
  rate_limited: 429,
  cooldown: 429,
  already_active: 409,
} as const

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

/** Listeners this process is hosting, by the session that owns each one. */
const serving = new Map<
  string,
  { bridge: HostedLanBridge; server: LanSessionServer; port: number; peerId: string }
>()

/** Stops the listener a session was hosting, if it had one. Safe to call twice. */
async function stopServing(sessionId: string): Promise<void> {
  const hosted = serving.get(sessionId)
  if (!hosted) return
  serving.delete(sessionId)
  hosted.server.stop()
  await hosted.bridge.close()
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
  requireOwnerPrincipal(req, { capability: 'content.read' })
  const now = Date.now()
  admission.prune(now)
  syncHealth.prune(now)
  return Response.json({
    ok: true,
    sessions: admission.active(),
    records: recentRecords(),
    hosting: hostingView(),
    queue: admission.queueSnapshot(),
    // The daily rollup and the newest outcome per session, so the sheet can say what happened.
    health: syncHealth.dailyRollup(),
    outcomes: Object.fromEntries(recentOutcomes),
  })
})

export const POST = withRoute(async (req: Request) => {
  // A key authenticates reads within its scopes; it does not start a sync session. A session moves
  // this install's content to a peer, so the caller has to be a person at a signed-in session.
  const principal = requireSessionOnly(req, {
    capability: 'content.edit',
    message: 'Starting a sync session is not a key action. Use a signed-in session.',
  })
  const body = await readJson(req, bodySchema)
  const now = Date.now()
  admission.prune(now)

  if (body.action === 'start') {
    const outcome = admission.start(
      { pairId: body.pairId, role: body.role, transport: body.transport, manual: body.manual },
      now,
    )
    if (!outcome.ok) {
      if (outcome.kind === 'no_such_peer') throw new ApiError(404, outcome.message)
      return jsonError(REFUSAL_STATUS[outcome.kind], outcome.message, outcome.detail, outcome.code)
    }
    if (outcome.queued) {
      return Response.json(
        { ok: true, queued: true, position: outcome.position, session: null },
        { status: 202 },
      )
    }
    return Response.json({ ok: true, queued: false, session: admission.present(outcome.session) })
  }

  const session = admission.get(body.sessionId)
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
    if (!isLocalNetworkHost(address.host))
      throw new ApiError(422, 'host is not on the local network')
    // Version first, before a byte moves (DISC-054): an older peer would otherwise fail deep in
    // the manifest with an error that tells nobody which side is behind.
    if ('version' in address && address.version !== undefined) {
      const negotiation = negotiateProtocol(LOCAL_PROTOCOL_RANGE, address.version)
      if (!negotiation.ok) {
        return jsonError(
          409,
          negotiation.behind === 'remote'
            ? 'that device runs an older version; update it to sync'
            : 'this device runs an older version than that one; update this app to sync',
          {
            pairId: session.snapshot().peerId,
            behind: negotiation.behind,
            version: address.version,
          },
          'version_mismatch',
        )
      }
    }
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
    const nowMs = Date.now()
    pruneResumeCaches(nowMs)
    const resume =
      resumeCaches.get(session.snapshot().peerId)?.cache ?? new Map<string, Uint8Array>()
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
        recordMergedChangeSet({ changeSet, peerId: session.snapshot().peerId, at: Date.now() })
      },
    })
    // Keep what the merge surfaced (LSYN-033): the response is a moment, the record is the point.
    const conflictRecord =
      conflicts.length > 0
        ? recordSessionConflicts({
            conflicts,
            sessionId: proof.sessionId,
            peerId: session.snapshot().peerId,
            at: Date.now(),
          })
        : { recorded: 0, error: null }
    if (result.ok) resumeCaches.delete(session.snapshot().peerId)
    else resumeCaches.set(session.snapshot().peerId, { cache: resume, at: nowMs })
    return Response.json({
      ok: result.ok,
      resumedChunks: result.resumedChunks ?? 0,
      session: admission.present(session),
      counts: result.counts,
      surfaced: result.surfaced ?? [],
      error: result.error ?? null,
      eventsError: result.eventsError ?? null,
      conflictsRecorded: conflictRecord.recorded,
      conflictsError: conflictRecord.error,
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
      onMerged: (changeSet) => {
        recordMergedChangeSet({ changeSet, peerId: session.snapshot().peerId, at: Date.now() })
      },
    })
    void host.finished.then((result) => {
      // The rows are merged; a missing history event is stated, never swallowed.
      if (result.eventsError)
        console.warn('[nearby] sync history not appended:', result.eventsError)
    })
    const held: { server?: LanSessionServer } = {}
    const bridge = await createHostedLanBridge((connection) =>
      held.server!.handleConnection(connection),
    )
    const port = await bridge.listen()
    const server = new LanSessionServer({
      sessionId: proof.sessionId,
      sessionToken: proof.token,
      handlers: host.handlers,
      binder: bridge.binder,
    })
    held.server = server
    server.start()
    serving.set(session.id, { bridge, server, port, peerId: session.snapshot().peerId })
    return Response.json({ ok: true, session: admission.present(session), port })
  }

  // cancel: stops whatever was started, frees the slot (the recorder starts the next peer).
  await stopServing(session.id)
  if (!session.isTerminal) session.cancel()
  return Response.json({ ok: true, session: admission.present(session) })
})
