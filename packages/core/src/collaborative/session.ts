/**
 * Page session membership and join (COL-004).
 *
 * One page session admits editors and viewers, checks the signed request window, keeps the editor
 * cap, and decides what a reconnect gets. Pure: the host passes the clock and the id factory, owns
 * the transport and stores the rows. Nothing here sleeps or reads a clock.
 */
import { COLLAB_PALETTE, assignColors } from '../collab-presence/palette'
// One definition, in `identity-crypto`, where the worker's signed-request ladder and
// `webhooks/sign.ts` already read it. A second copy here meant two constants that agree today and
// could stop agreeing without anyone noticing; a signed-request window is not a display string.
// COL-004 rule 1 still governs the join: a request older than the window is rejected.
import { SIGNED_REQUEST_WINDOW_MS } from '../identity-crypto'
/** At most this many editors on one page (proposal). */
export const EDITOR_CAP = 20
/** At most this many viewers on one page (proposal). */
export const VIEWER_CAP = 100
/** A reconnect inside this window keeps the same session id (rule 6). */
export const RECONNECT_SAME_SESSION_MS = 60_000
/** A session with no heartbeat for this long is closed (rule 5, COL-002 rule 7). */
export const SESSION_EXPIRE_MS = 60_000
/** Reconnect backoff starts here and doubles (rule 4). */
export const BACKOFF_MIN_MS = 1_000
/** Reconnect backoff never exceeds this (rule 4). */
export const BACKOFF_MAX_MS = 30_000

export type SessionMode = 'edit' | 'read-only'
export type SessionPhase =
  'connecting' | 'live' | 'reconnecting' | 'offline' | 'read-only' | 'closed'

/** Join failures a client can act on. */
export type SessionJoinCode =
  'page_forbidden' | 'signature_expired' | 'session_full_readonly' | 'page_archived'

export interface JoinInput {
  pageId: string
  userId: string
  deviceId: string
  tabId: string
  /** When the device signed the join request, ms. */
  signedAt: number
  /** The host clock at join time, ms. */
  now: number
  /** The user may read the page. */
  canRead: boolean
  /** The user may edit the page right now. */
  canEdit: boolean
  /** The page is archived; joining is terminal. */
  archived?: boolean
}

export interface SessionRecord {
  sessionId: string
  pageId: string
  userId: string
  deviceId: string
  tabId: string
  mode: SessionMode
  phase: SessionPhase
  color: string
  joinedAt: number
  lastSeenAt: number
  /** True while this session holds one of the editor slots. */
  editorSlot: boolean
  /** Last acknowledged channel sequence number. */
  seq: number
}

export type JoinResult =
  | { ok: true; session: SessionRecord; reused: boolean; reason?: string }
  | { ok: false; code: SessionJoinCode; reason: string }

export interface SessionRegistryOptions {
  /** Opaque id factory. Tests inject a counter so ids are deterministic. */
  makeId?: () => string
  /** Clock used when a method is called without an explicit `now`. */
  now?: () => number
}

function defaultId(): string {
  const c = (globalThis as { crypto?: { randomUUID?: () => string } }).crypto
  if (c?.randomUUID) return c.randomUUID()
  return `s-${Math.random().toString(36).slice(2)}-${Date.now().toString(36)}`
}

/**
 * Exponential backoff from 1 s to 30 s with jitter (COL-004 rule 4). `random` returns [0, 1);
 * the result is in [0.5 * base, base], so it never goes below the 1 s floor.
 */
export function reconnectDelay(attempt: number, random: () => number = Math.random): number {
  const base = Math.min(BACKOFF_MAX_MS, BACKOFF_MIN_MS * 2 ** Math.max(0, attempt))
  return Math.round(base * (0.5 + random() * 0.5))
}

/**
 * The live sessions of one page. The host calls `join`, `heartbeat`, `drop`, `setPermission`,
 * `expire` and `leave`; the registry never talks to a socket or a database.
 */
export class SessionRegistry {
  private readonly sessions = new Map<string, SessionRecord>()
  private readonly issued = new Set<string>()
  private readonly colors = new Map<string, string>()
  private readonly makeId: () => string
  private readonly clock: () => number

  constructor(opts: SessionRegistryOptions = {}) {
    this.makeId = opts.makeId ?? defaultId
    this.clock = opts.now ?? (() => Date.now())
  }

  private newId(): string {
    for (;;) {
      const id = this.makeId()
      if (!this.issued.has(id)) {
        this.issued.add(id)
        return id
      }
    }
  }

  private active(): SessionRecord[] {
    return [...this.sessions.values()].filter((s) => s.phase !== 'closed')
  }

  /** Editors currently holding a slot. */
  editorCount(): number {
    return this.active().filter((s) => s.editorSlot).length
  }

  /** Read-only sessions currently connected. */
  viewerCount(): number {
    return this.active().filter((s) => !s.editorSlot).length
  }

  get(sessionId: string): SessionRecord | undefined {
    return this.sessions.get(sessionId)
  }

  /**
   * Admit a tab. A reconnect inside 60 s reuses the session id and colour; a later one closes the
   * old row and starts a new session id. A second join from the same tab replaces the first so a
   * duplicated tab cannot hold two editor slots (rule 10).
   */
  join(input: JoinInput): JoinResult {
    if (input.archived) {
      return { ok: false, code: 'page_archived', reason: 'This page is archived.' }
    }
    if (!input.canRead) {
      return {
        ok: false,
        code: 'page_forbidden',
        reason: 'You no longer have access to this page.',
      }
    }
    if (input.now - input.signedAt > SIGNED_REQUEST_WINDOW_MS) {
      return { ok: false, code: 'signature_expired', reason: 'The signed request has expired.' }
    }

    const existing = this.findReconnect(input, input.now)
    if (existing) {
      existing.lastSeenAt = input.now
      existing.phase = existing.mode === 'read-only' ? 'read-only' : 'live'
      return { ok: true, session: existing, reused: true }
    }

    // A stale row for this tab is replaced rather than kept as a second slot.
    for (const s of this.active()) {
      if (s.pageId === input.pageId && s.userId === input.userId && s.tabId === input.tabId) {
        this.close(s.sessionId, input.now)
      }
    }

    let mode: SessionMode = input.canEdit ? 'edit' : 'read-only'
    let reason: string | undefined
    if (input.canEdit && this.editorCount() >= EDITOR_CAP) {
      mode = 'read-only'
      reason = 'The page is full for editors, so you joined read-only.'
    }
    if (this.viewerCount() >= VIEWER_CAP) {
      return { ok: false, code: 'session_full_readonly', reason: 'The page is full.' }
    }

    const sessionId = this.newId()
    const record: SessionRecord = {
      sessionId,
      pageId: input.pageId,
      userId: input.userId,
      deviceId: input.deviceId,
      tabId: input.tabId,
      mode,
      phase: mode === 'read-only' ? 'read-only' : 'live',
      color: this.assignColor(input.userId),
      joinedAt: input.now,
      lastSeenAt: input.now,
      editorSlot: mode === 'edit',
      seq: 0,
    }
    this.sessions.set(sessionId, record)
    return { ok: true, session: record, reused: false, reason }
  }

  private findReconnect(input: JoinInput, now: number): SessionRecord | undefined {
    for (const s of this.active()) {
      if (
        s.pageId === input.pageId &&
        s.userId === input.userId &&
        s.deviceId === input.deviceId &&
        s.tabId === input.tabId &&
        now - s.lastSeenAt <= RECONNECT_SAME_SESSION_MS
      ) {
        return s
      }
    }
    return undefined
  }

  private assignColor(userId: string): string {
    const order = this.active()
      .sort((a, b) => a.joinedAt - b.joinedAt)
      .map((s) => s.userId)
    if (!order.includes(userId)) order.push(userId)
    const map = assignColors(order, this.colors)
    for (const [id, color] of map) this.colors.set(id, color)
    return this.colors.get(userId) ?? COLLAB_PALETTE[0]
  }

  /** Refresh a session. A read-only session stays read-only. */
  heartbeat(sessionId: string, now = this.clock()): SessionRecord | undefined {
    const s = this.sessions.get(sessionId)
    if (!s || s.phase === 'closed') return undefined
    s.lastSeenAt = now
    if (s.phase === 'offline' || s.phase === 'reconnecting') {
      s.phase = s.mode === 'read-only' ? 'read-only' : 'live'
    }
    return s
  }

  /** The socket dropped; the session waits for a reconnect. */
  drop(sessionId: string): SessionRecord | undefined {
    const s = this.sessions.get(sessionId)
    if (!s || s.phase === 'closed') return undefined
    s.phase = 'reconnecting'
    return s
  }

  /** Explicit leave, for example `navigator.sendBeacon` on tab close (rule 5). */
  leave(sessionId: string, now = this.clock()): void {
    this.close(sessionId, now)
  }

  private close(sessionId: string, now: number): void {
    const s = this.sessions.get(sessionId)
    if (!s) return
    s.phase = 'closed'
    s.editorSlot = false
    s.lastSeenAt = now
  }

  /**
   * A permission downgrade closes the write channel and keeps read (rule 2). An upgrade is not
   * applied automatically: the client rejoins so the editor cap is checked again.
   */
  setPermission(userId: string, canEdit: boolean, now = this.clock()): SessionRecord[] {
    if (canEdit) return []
    const changed: SessionRecord[] = []
    for (const s of this.active()) {
      if (s.userId !== userId) continue
      if (s.mode === 'edit') {
        s.mode = 'read-only'
        s.phase = 'read-only'
        s.editorSlot = false
        s.lastSeenAt = now
        changed.push(s)
      }
    }
    return changed
  }

  /** Close sessions whose last heartbeat is older than 60 s (rule 5, COL-002 rule 7). */
  expire(now = this.clock()): SessionRecord[] {
    const expired: SessionRecord[] = []
    for (const s of this.active()) {
      if (now - s.lastSeenAt > SESSION_EXPIRE_MS) {
        this.close(s.sessionId, now)
        expired.push(s)
      }
    }
    return expired
  }

  /** Every live session, in join order. */
  list(): SessionRecord[] {
    return this.active().sort((a, b) => a.joinedAt - b.joinedAt)
  }
}
