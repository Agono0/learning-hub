/**
 * Sync session lifecycle for local sync (spec 26-local-sync, LSYN-002).
 *
 * A session is one bounded exchange between two paired devices: connecting, connected,
 * exchanging, merging, done or failed (LSYN-002 rule 1). Every path writes exactly one
 * session record, success or failure (rule 2), sessions are single-peer and pairwise (rule 4),
 * and a second session with the same peer is refused with `already_active` (rule 6).
 *
 * This module is runtime-neutral and in-memory: the record is handed to an injected
 * `SessionRecorder`, and persistence (the `sync_sessions` table) lands with its own
 * migration. Resume state (`lastAckedChunk`) and the 24 hour abandonment rule come from
 * LSYN-004 rules 2 and 5.
 *
 * Cancel is honored by construction rather than by polling: `cancel()` moves the session to
 * its terminal failed state immediately and records it, so any transfer loop observing the
 * snapshot or events stops well within one second (LSYN-002 UI rule).
 */
import type { WireErrorCode } from './protocol'
import type { TransportErrorCode } from '../share-channels/transport'

export type LocalSyncSessionState =
  'connecting' | 'connected' | 'exchanging' | 'merging' | 'done' | 'failed'

/** A session stale beyond this is abandoned and closed as failed (LSYN-004 rule 5, proposal). */
export const SESSION_MAX_AGE_MS = 24 * 60 * 60 * 1000

/**
 * Failure codes needed by this slice beyond the wire set: `already_active` refuses a
 * duplicate session (LSYN-002 rule 6) and `abandoned` closes a stale one (LSYN-004 rule 5).
 * The full local additions list (LSYN-009) lands with `local-sync/errors.ts`.
 */
export type LocalSessionFailureCode = 'already_active' | 'abandoned'

/**
 * Session failures reuse the channel transport codes (LSYN-009 rule 1), accept the wire
 * error set for protocol-level failures (LSYN-070), and add the local codes above (rule 2).
 */
export type SessionFailureCode = TransportErrorCode | WireErrorCode | LocalSessionFailureCode

/** Merge outcome counts a session reports on completion (LSYN-006 merge result shape). */
export interface SessionDoneCounts {
  inserted: number
  updated: number
  tombstoned: number
  cardsToReplay: number
}

export interface SessionSummary extends SessionDoneCounts {
  bytesIn: number
  bytesOut: number
}

export type LocalSyncSessionEvent =
  | {
      type: 'state_change'
      sessionId: string
      state: LocalSyncSessionState
      previous: LocalSyncSessionState
    }
  | { type: 'progress'; sessionId: string; bytesIn: number; bytesOut: number }
  | { type: 'done'; sessionId: string; summary: SessionSummary }
  | { type: 'failed'; sessionId: string; code: SessionFailureCode }

/** One record per session, written at the terminal state (LSYN-002 rule 2). */
export interface SyncSessionRecord {
  id: string
  peerId: string
  transport: string
  role: 'host' | 'guest'
  state: 'done' | 'failed'
  startedAt: number
  endedAt: number
  bytesIn: number
  bytesOut: number
  lastAckedChunk: number | null
  lastError: { code: SessionFailureCode; message?: string } | null
}

export interface SessionRecorder {
  record(entry: SyncSessionRecord): void
}

export interface SessionSnapshot {
  id: string
  peerId: string
  transport: string
  role: 'host' | 'guest'
  state: LocalSyncSessionState
  bytesIn: number
  bytesOut: number
  lastAckedChunk: number | null
  lastError: { code: SessionFailureCode; message?: string } | null
  startedAt: number
  endedAt: number | null
}

const LEGAL_TRANSITIONS: Record<LocalSyncSessionState, readonly LocalSyncSessionState[]> = {
  connecting: ['connected', 'failed'],
  connected: ['exchanging', 'failed'],
  exchanging: ['merging', 'failed'],
  merging: ['done', 'failed'],
  done: [],
  failed: [],
}

export class SessionStateError extends Error {
  constructor(from: LocalSyncSessionState, to: LocalSyncSessionState) {
    super(`session: illegal transition ${from} -> ${to}`)
    this.name = 'SessionStateError'
  }
}

export class SyncSession {
  private state: LocalSyncSessionState = 'connecting'
  private bytesIn = 0
  private bytesOut = 0
  private lastAckedChunk: number | null = null
  private lastError: { code: SessionFailureCode; message?: string } | null = null
  private readonly startedAt: number
  private endedAt: number | null = null
  private lastActivityAt: number
  private recorded = false
  private readonly listeners = new Set<(event: LocalSyncSessionEvent) => void>()

  readonly id: string
  readonly peerId: string
  readonly transport: string
  readonly role: 'host' | 'guest'

  constructor(options: {
    id: string
    peerId: string
    transport: string
    role: 'host' | 'guest'
    recorder: SessionRecorder
    now?: () => number
  }) {
    this.id = options.id
    this.peerId = options.peerId
    this.transport = options.transport
    this.role = options.role
    this.recorder = options.recorder
    this.now = options.now ?? (() => Date.now())
    this.startedAt = this.now()
    this.lastActivityAt = this.startedAt
  }

  private readonly recorder: SessionRecorder
  private readonly now: () => number

  onEvent(listener: (event: LocalSyncSessionEvent) => void): () => void {
    this.listeners.add(listener)
    return () => this.listeners.delete(listener)
  }

  private emit(event: LocalSyncSessionEvent): void {
    for (const listener of this.listeners) listener(event)
  }

  private touch(): void {
    this.lastActivityAt = this.now()
  }

  get isTerminal(): boolean {
    return this.state === 'done' || this.state === 'failed'
  }

  get cancelled(): boolean {
    return this.state === 'failed' && this.lastError?.code === 'cancelled'
  }

  snapshot(): SessionSnapshot {
    return {
      id: this.id,
      peerId: this.peerId,
      transport: this.transport,
      role: this.role,
      state: this.state,
      bytesIn: this.bytesIn,
      bytesOut: this.bytesOut,
      lastAckedChunk: this.lastAckedChunk,
      lastError: this.lastError,
      startedAt: this.startedAt,
      endedAt: this.endedAt,
    }
  }

  private setState(to: LocalSyncSessionState): void {
    if (!LEGAL_TRANSITIONS[this.state].includes(to)) {
      throw new SessionStateError(this.state, to)
    }
    const previous = this.state
    this.state = to
    this.touch()
    if (this.isTerminal) {
      this.endedAt = this.now()
      this.recordOnce()
    }
    this.emit({ type: 'state_change', sessionId: this.id, state: to, previous })
  }

  private recordOnce(): void {
    if (this.recorded) return
    this.recorded = true
    this.recorder.record({
      id: this.id,
      peerId: this.peerId,
      transport: this.transport,
      role: this.role,
      state: this.state as 'done' | 'failed',
      startedAt: this.startedAt,
      endedAt: this.endedAt ?? this.now(),
      bytesIn: this.bytesIn,
      bytesOut: this.bytesOut,
      lastAckedChunk: this.lastAckedChunk,
      lastError: this.lastError,
    })
  }

  markConnected(): void {
    this.setState('connected')
  }

  beginExchange(): void {
    this.setState('exchanging')
  }

  beginMerge(): void {
    this.setState('merging')
  }

  /** Progress accounting during the exchange phase; emits `progress` (LSYN-002 events). */
  addProgress(delta: { bytesIn?: number; bytesOut?: number }): void {
    if (this.state !== 'exchanging') {
      throw new SessionStateError(this.state, 'exchanging')
    }
    this.bytesIn += delta.bytesIn ?? 0
    this.bytesOut += delta.bytesOut ?? 0
    this.touch()
    this.emit({
      type: 'progress',
      sessionId: this.id,
      bytesIn: this.bytesIn,
      bytesOut: this.bytesOut,
    })
  }

  /** The last chunk the peer acknowledged; persisted for resume (LSYN-004 rule 2). */
  ackChunk(index: number): void {
    if (!Number.isInteger(index) || index < 0) {
      throw new Error(`session: chunk ack index ${index} is not a non-negative integer`)
    }
    this.lastAckedChunk = index
    this.touch()
  }

  complete(counts: SessionDoneCounts): void {
    this.setState('done')
    this.emit({
      type: 'done',
      sessionId: this.id,
      summary: { ...counts, bytesIn: this.bytesIn, bytesOut: this.bytesOut },
    })
  }

  /** Terminates the session with a failure code. A terminal session never records twice. */
  fail(code: SessionFailureCode, message?: string): void {
    if (this.isTerminal) return
    this.lastError = { code, message }
    this.setState('failed')
    this.emit({ type: 'failed', sessionId: this.id, code })
  }

  /** Cancel stops the session immediately and records it (LSYN-002 acceptance). */
  cancel(): void {
    this.fail('cancelled')
  }

  /** Closes the session as `abandoned` when it has been stale over 24 hours (LSYN-004 rule 5). */
  abandonIfStale(now: number = this.now()): boolean {
    if (this.isTerminal) return false
    if (now - this.lastActivityAt <= SESSION_MAX_AGE_MS) return false
    this.fail('abandoned')
    return true
  }
}

export type SessionStartResult = { ok: true } | { ok: false; code: 'already_active' }

/**
 * In-memory guard for one active session per peer (LSYN-002 rules 4 and 6). The transport
 * layer owns a registry per process; a duplicate attempt is refused, never queued.
 */
export class SessionRegistry {
  private readonly activeByPeer = new Map<string, SyncSession>()

  tryStart(session: SyncSession): SessionStartResult {
    const active = this.activeByPeer.get(session.peerId)
    if (active && !active.isTerminal) {
      return { ok: false, code: 'already_active' }
    }
    this.activeByPeer.set(session.peerId, session)
    session.onEvent((event) => {
      if (event.type === 'state_change' && (event.state === 'done' || event.state === 'failed')) {
        if (this.activeByPeer.get(session.peerId) === session) {
          this.activeByPeer.delete(session.peerId)
        }
      }
    })
    return { ok: true }
  }

  activeFor(peerId: string): SyncSession | null {
    const session = this.activeByPeer.get(peerId)
    return session && !session.isTerminal ? session : null
  }

  /** Abandons every stale session; the receiver clears its staging area (LSYN-004 rule 5). */
  sweepStale(now?: number): number {
    let swept = 0
    for (const session of this.activeByPeer.values()) {
      if (session.abandonIfStale(now)) swept++
    }
    return swept
  }
}
