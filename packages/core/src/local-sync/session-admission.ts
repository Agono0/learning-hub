/**
 * Session admission (spec 26-local-sync LSYN-002, LSYN-050, LSYN-061), in core.
 *
 * `start` is the only way a session gets a slot: it passes the per-peer limiter, takes a place in
 * the queue and the registry, and a freed slot starts the next waiting peer. Running and serving
 * a session never admit anything; they execute a session that `SessionAdmission.start` already
 * admitted. This class lives next to the pair-key seam so that every runtime that can host a
 * session (the web server, the desktop webview) shares one admission path. A second path that
 * starts a server without passing the limiter must not exist.
 *
 * Core imports no database and no HTTP: the peer reads and the "last synced" write are the
 * `AdmissionPeers` port, and the outcome of `start` is a plain result the caller maps to its
 * transport (the web route maps `kind` to a status code). State is in memory: a restart or reload
 * ends in-flight sessions. Every terminal session produces exactly one record through the
 * `SyncSession` state machine; the records are kept in a small ring here.
 */
import { PeerSessionLimiter } from './rate-limits'
import { SessionQueue } from './session-queue'
import {
  SessionRegistry,
  SyncSession,
  type LocalSyncSessionEvent,
  type SessionRecorder,
  type SessionSummary,
  type SyncSessionRecord,
} from './session'

export interface AdmissionPeer {
  pairId: string
  revokedAt: number | null
  lastSyncAt: number | null
}

/** What admission needs from the runtime's paired-device store. */
export interface AdmissionPeers {
  getPeer(pairId: string): AdmissionPeer | null
  /** A finished sync updates the device list's "last synced" line immediately. */
  markSynced(pairId: string, at: number): void
  label(pairId: string): string
}

export interface AdmissionOptions {
  peers: AdmissionPeers
  /** Called when a session reaches a terminal state, so the runtime can close what it hosted. */
  onSessionEnded?: (sessionId: string) => void
  /** Called once per terminal session with its record and completion counts, to persist them. */
  onRecord?: (record: SyncSessionRecord, summary: SessionSummary | undefined) => void
}

export interface StartRequest {
  pairId: string
  role: 'host' | 'guest'
  transport: string
  /** The person pressing sync on this device; an automatic caller passes false (LSYN-061). */
  manual: boolean
}

export type StartRefusal =
  | {
      ok: false
      kind: 'no_such_peer'
      message: string
      code?: undefined
      detail: Record<string, unknown>
    }
  | {
      ok: false
      kind: 'peer_revoked'
      message: string
      code: 'peer_revoked'
      detail: Record<string, unknown>
    }
  | {
      ok: false
      kind: 'rate_limited'
      message: string
      code: string
      detail: Record<string, unknown>
    }
  | {
      ok: false
      kind: 'cooldown'
      message: string
      code: 'cooldown'
      detail: Record<string, unknown>
    }
  | {
      ok: false
      kind: 'already_active'
      message: string
      code: string
      detail: Record<string, unknown>
    }

export type StartOutcome =
  | { ok: true; queued: false; session: SyncSession }
  | { ok: true; queued: true; position: number | null }
  | StartRefusal

export interface PresentedRecord extends SyncSessionRecord {
  peerLabel: string
  summary?: SessionSummary
}

const TERMINAL_SESSION_GRACE_MS = 10 * 60_000
const RECENT_RECORDS_LIMIT = 50

export class SessionAdmission {
  private readonly registry = new SessionRegistry()
  private readonly queue = new SessionQueue()
  private readonly limiter = new PeerSessionLimiter()
  private readonly pendingRequests = new Map<
    string,
    { transport: string; role: 'host' | 'guest' }
  >()
  private readonly sessionsById = new Map<string, SyncSession>()
  private readonly doneSummaries = new Map<string, SessionSummary>()
  private readonly recentRecords: PresentedRecord[] = []
  private readonly peers: AdmissionPeers
  private readonly onSessionEnded: (sessionId: string) => void
  private readonly onRecord: (
    record: SyncSessionRecord,
    summary: SessionSummary | undefined,
  ) => void

  private readonly recorder: SessionRecorder = {
    record: (entry) => {
      if (entry.state === 'done') {
        this.peers.markSynced(entry.peerId, entry.endedAt)
        this.queue.complete(entry.peerId)
        this.limiter.complete(entry.peerId, entry.endedAt)
      } else if (entry.lastError?.code === 'cancelled') {
        // The person on this device cancelled: no cooldown, they may start again right away.
        this.queue.complete(entry.peerId)
        this.limiter.complete(entry.peerId, entry.endedAt)
      } else {
        // A failed session makes the peer sit out the cooldown (LSYN-052 rule 3, LSYN-061 rule 2).
        this.queue.fail(entry.peerId, entry.endedAt)
        this.limiter.fail(entry.peerId, entry.endedAt)
      }
      const presented: PresentedRecord = { ...entry, peerLabel: this.peers.label(entry.peerId) }
      const summary = this.doneSummaries.get(entry.id)
      if (summary) presented.summary = summary
      this.onRecord(entry, summary)
      this.recentRecords.unshift(presented)
      if (this.recentRecords.length > RECENT_RECORDS_LIMIT) this.recentRecords.pop()
      // The session is over, so whatever it hosted goes with it.
      this.onSessionEnded(entry.id)
      // A slot just freed: the next waiting peer starts without another request from its device.
      this.startNextQueued(entry.endedAt)
    },
  }

  constructor(options: AdmissionOptions) {
    this.peers = options.peers
    this.onSessionEnded = options.onSessionEnded ?? (() => undefined)
    this.onRecord = options.onRecord ?? (() => undefined)
  }

  /** The single admission path. */
  start(request: StartRequest, now: number): StartOutcome {
    const { pairId } = request
    const peer = this.peers.getPeer(pairId)
    if (!peer) {
      return {
        ok: false,
        kind: 'no_such_peer',
        message: 'no such paired device',
        detail: { pairId },
      }
    }
    if (peer.revokedAt !== null) {
      return {
        ok: false,
        kind: 'peer_revoked',
        message: 'the pairing with this device was revoked',
        code: 'peer_revoked',
        detail: { pairId },
      }
    }
    // LSYN-061: a caller that is not the person pressing sync obeys this peer's timing limits.
    const verdict = this.limiter.canStart(pairId, now, { manual: request.manual })
    if (!verdict.allowed && verdict.reason !== 'session_active') {
      return {
        ok: false,
        kind: 'rate_limited',
        message: 'that device cannot start a session with this one yet',
        code: verdict.reason,
        detail: { pairId, reason: verdict.reason, retryAfterMs: verdict.retryAfterMs },
      }
    }

    // LSYN-050: take a place in the queue; the cap decides whether this one runs now.
    const enqueued = this.queue.enqueue(
      {
        peerId: pairId,
        queueClass: 'manual',
        direction: 'outgoing',
        requestedAt: now,
        lastSuccessAt: peer.lastSyncAt,
      },
      now,
    )
    if (!enqueued.queued) {
      return {
        ok: false,
        kind: 'cooldown',
        message: 'that device is cooling down after a failed sync',
        code: 'cooldown',
        detail: { pairId, retryAfterMs: enqueued.retryAfterMs },
      }
    }
    if (enqueued.joinedRunning) {
      // LSYN-002 rule 6: a duplicate session is refused, never queued.
      return {
        ok: false,
        kind: 'already_active',
        message: 'a sync session with this device is already active',
        code: 'already_active',
        detail: { pairId },
      }
    }

    const nextUp = this.queue.next(now)
    if (!nextUp || nextUp.peerId !== pairId) {
      this.pendingRequests.set(pairId, { transport: request.transport, role: request.role })
      return {
        ok: true,
        queued: true,
        position: this.queue.positionOf(pairId) ?? enqueued.position,
      }
    }

    this.pendingRequests.delete(pairId)
    const session = new SyncSession({
      id: crypto.randomUUID(),
      peerId: pairId,
      transport: request.transport,
      role: request.role,
      recorder: this.recorder,
    })
    const started = this.registry.tryStart(session)
    if (!started.ok) {
      this.queue.complete(pairId)
      return {
        ok: false,
        kind: 'already_active',
        message: 'a sync session with this device is already active',
        code: started.code,
        detail: { pairId },
      }
    }
    this.track(session)
    this.limiter.begin(pairId)
    return { ok: true, queued: false, session }
  }

  get(sessionId: string): SyncSession | undefined {
    return this.sessionsById.get(sessionId)
  }

  /** Terminal sessions stay for a short grace so the UI's next poll sees the final state. */
  prune(now: number): void {
    for (const [id, session] of this.sessionsById) {
      const endedAt = session.snapshot().endedAt
      if (session.isTerminal && endedAt !== null && endedAt + TERMINAL_SESSION_GRACE_MS < now) {
        this.sessionsById.delete(id)
        this.doneSummaries.delete(id)
      }
    }
  }

  present(session: SyncSession) {
    const snapshot = session.snapshot()
    return {
      ...snapshot,
      pairId: snapshot.peerId,
      peerLabel: this.peers.label(snapshot.peerId),
    }
  }

  active() {
    return [...this.sessionsById.values()].filter((s) => !s.isTerminal).map((s) => this.present(s))
  }

  records(): PresentedRecord[] {
    return this.recentRecords
  }

  queueSnapshot() {
    return {
      running: this.queue.running(),
      waiting: this.queue.waitingPeers().map((entry) => ({
        pairId: entry.peerId,
        position: this.queue.positionOf(entry.peerId),
      })),
    }
  }

  /** Opens a session for a peer the queue just released, or drops the entry when it cannot run. */
  private startNextQueued(now: number): void {
    for (;;) {
      const nextUp = this.queue.next(now)
      if (!nextUp) return
      const peer = this.peers.getPeer(nextUp.peerId)
      const requested = this.pendingRequests.get(nextUp.peerId)
      this.pendingRequests.delete(nextUp.peerId)
      if (!peer || peer.revokedAt !== null || !requested) {
        this.queue.complete(nextUp.peerId)
        continue
      }
      const session = new SyncSession({
        id: crypto.randomUUID(),
        peerId: nextUp.peerId,
        transport: requested.transport,
        role: requested.role,
        recorder: this.recorder,
      })
      const started = this.registry.tryStart(session)
      if (!started.ok) {
        this.queue.complete(nextUp.peerId)
        continue
      }
      this.track(session)
      this.limiter.begin(nextUp.peerId)
      return
    }
  }

  private track(session: SyncSession): void {
    this.sessionsById.set(session.id, session)
    session.onEvent((event: LocalSyncSessionEvent) => {
      if (event.type === 'done') this.doneSummaries.set(session.id, event.summary)
    })
  }
}
