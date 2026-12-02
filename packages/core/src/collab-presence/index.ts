/**
 * Presence and page-session lifecycle rules (spec 09, COL-002, COL-004, COL-083, COL-086, COL-174,
 * COL-714, COL-1233, COL-1284).
 *
 * These are the decisions the server makes about people in a shared page, kept out of the database and
 * the socket so both hosts reach the same answer:
 *
 *   - A presence row is one person on one device in one tab. Two tabs are two rows, and a person is
 *     present in a page when at least one of their rows is not `left` (COL-083: the list is by person,
 *     the rows are by tab).
 *   - A beat moves a row forward. Nothing else does: a row that stops beating ages through `idle`,
 *     then `away`, then it is expired (COL-002). Expiry is decided by comparing the clock to the last
 *     beat, never by a timer that may not have run, because a phone that was asleep never ran it.
 *   - A session ends when it is closed, when the page is deleted, or when it has had no live row for
 *     longer than the session grace period. The reason is recorded, because "ended" with no reason is
 *     the thing that makes a bug unreportable (COL-1284).
 *   - Catch-up after a reconnect is a cursor read, not a re-send: a client that comes back with the
 *     last sequence it saw gets the events after it, bounded, and is told when the gap is too large to
 *     replay so it resyncs instead of silently missing events (COL-086, COL-714).
 *
 * Every threshold is a named constant here, so the server, the tests and the spec quote one number.
 */

/** A tab's presence state. `left` is terminal until a new beat arrives. */
export type PresenceState = 'active' | 'idle' | 'away' | 'left'

/** COL-002: how long a tab stays `active` without a beat, and when it stops counting as present. */
export const PRESENCE_IDLE_AFTER_MS = 60_000
export const PRESENCE_AWAY_AFTER_MS = 5 * 60_000
export const PRESENCE_EXPIRE_AFTER_MS = 30 * 60_000

/** COL-1284: how long a session with no live tab is kept before it is closed for being empty. */
export const SESSION_EMPTY_CLOSE_AFTER_MS = 15 * 60_000

/** COL-086: the largest gap a catch-up will replay; beyond it the client must resync. */
export const CATCH_UP_MAX_EVENTS = 500

export interface PresenceRow {
  readonly sessionId: string
  readonly userId: string
  readonly deviceId: string
  readonly tabId: string
  readonly lastSeenAt: number
  /** Set when the tab said goodbye; a row with a `leftAt` never returns to active by aging. */
  readonly leftAt: number | null
}

/** COL-002: the state a row is in at `now`, from the clock alone. */
export function presenceState(row: PresenceRow, now: number): PresenceState {
  if (row.leftAt !== null) return 'left'
  const quiet = now - row.lastSeenAt
  if (quiet >= PRESENCE_EXPIRE_AFTER_MS) return 'left'
  if (quiet >= PRESENCE_AWAY_AFTER_MS) return 'away'
  if (quiet >= PRESENCE_IDLE_AFTER_MS) return 'idle'
  return 'active'
}

export interface PresentPerson {
  readonly userId: string
  /** The state of the person's strongest live tab, so one active tab reads as present. */
  readonly state: Exclude<PresenceState, 'left'>
  readonly tabs: number
  readonly lastSeenAt: number
}

const STATE_RANK: Readonly<Record<PresenceState, number>> = {
  active: 0,
  idle: 1,
  away: 2,
  left: 3,
}

/**
 * COL-083: the presence list is one row per person, carrying the strongest state among their live
 * tabs, and it never names a person whose every tab has left or expired.
 */
export function presentPeople(rows: readonly PresenceRow[], now: number): readonly PresentPerson[] {
  const byUser = new Map<string, { state: PresenceState; tabs: number; lastSeenAt: number }>()
  for (const row of rows) {
    const state = presenceState(row, now)
    if (state === 'left') continue
    const current = byUser.get(row.userId)
    if (!current) {
      byUser.set(row.userId, { state, tabs: 1, lastSeenAt: row.lastSeenAt })
      continue
    }
    byUser.set(row.userId, {
      state: STATE_RANK[state] < STATE_RANK[current.state] ? state : current.state,
      tabs: current.tabs + 1,
      lastSeenAt: Math.max(current.lastSeenAt, row.lastSeenAt),
    })
  }
  return [...byUser.entries()]
    .map(([userId, value]) => ({
      userId,
      state: value.state as Exclude<PresenceState, 'left'>,
      tabs: value.tabs,
      lastSeenAt: value.lastSeenAt,
    }))
    .sort((a, b) => STATE_RANK[a.state] - STATE_RANK[b.state] || b.lastSeenAt - a.lastSeenAt)
}

export type JoinRefusal = 'session-closed' | 'session-expired' | 'page-deleted'

export type JoinResult =
  | { readonly ok: true; readonly joinedAt: number }
  | { readonly ok: false; readonly reason: JoinRefusal }

export interface SessionFacts {
  readonly closedAt: number | null
  readonly startedAt: number
  readonly pageDeleted: boolean
}

/** COL-1284: a session is stale after a day of its own grace period; the number is one constant. */
export const SESSION_STALE_AFTER_MS = SESSION_EMPTY_CLOSE_AFTER_MS * 24

/**
 * COL-004: joining a page session is allowed while it is open, it has not gone stale, and its page
 * still exists. A refused join says which of the three it was, so the client can show a different
 * sentence for "this ended" and "this page is gone".
 */
export function joinSession(session: SessionFacts, now: number): JoinResult {
  if (session.pageDeleted) return { ok: false, reason: 'page-deleted' }
  if (session.closedAt !== null) return { ok: false, reason: 'session-closed' }
  if (now - session.startedAt > SESSION_STALE_AFTER_MS) return { ok: false, reason: 'session-expired' }
  return { ok: true, joinedAt: now }
}

export type CloseReason = 'closed-by-owner' | 'page-deleted' | 'empty' | 'expired'

export interface SessionCloseInput {
  readonly session: SessionFacts
  readonly rows: readonly PresenceRow[]
  readonly now: number
  /** The owner closed it on purpose; that wins over every other reason. */
  readonly ownerClosed: boolean
  readonly graceMs?: number
}

/**
 * COL-1284: why a session should end right now, or null when it should keep running. The order is
 * stated: an owner close is the owner's action, a deleted page is the page's, an empty session is
 * empty, and only then the age.
 */
export function sessionCloseReason(input: SessionCloseInput): CloseReason | null {
  const grace = input.graceMs ?? SESSION_EMPTY_CLOSE_AFTER_MS
  if (input.ownerClosed) return 'closed-by-owner'
  if (input.session.pageDeleted) return 'page-deleted'
  if (input.session.closedAt !== null) return null
  const live = input.rows.filter((row) => presenceState(row, input.now) !== 'left')
  if (live.length === 0) {
    const lastSeen = input.rows.reduce(
      (latest, row) => Math.max(latest, row.lastSeenAt),
      input.session.startedAt,
    )
    if (input.now - lastSeen >= grace) return 'empty'
  }
  if (input.now - input.session.startedAt >= SESSION_STALE_AFTER_MS) return 'expired'
  return null
}

export interface SessionEvent {
  /** Strictly increasing per session; the cursor a client sends back is the last one it applied. */
  readonly seq: number
  readonly kind: string
  readonly at: number
}

export type CatchUpResult =
  | {
      readonly ok: true
      readonly events: readonly SessionEvent[]
      /** True when the client was ahead of the server, so it must resync rather than trust its cursor. */
      readonly resync: boolean
    }
  | { readonly ok: false; readonly reason: 'gap-too-large' }

/**
 * COL-086: what a client that reconnects with `cursor` has missed. A gap larger than
 * `CATCH_UP_MAX_EVENTS` is refused with `gap-too-large` rather than truncated, because a client that
 * silently missed 400 events looks exactly like a client that has them.
 */
export function catchUp(
  events: readonly SessionEvent[],
  cursor: number,
  maxEvents: number = CATCH_UP_MAX_EVENTS,
): CatchUpResult {
  const highest = events.reduce((max, event) => Math.max(max, event.seq), 0)
  if (cursor > highest) return { ok: true, events: [], resync: true }
  const missed = events.filter((event) => event.seq > cursor)
  if (missed.length > maxEvents) return { ok: false, reason: 'gap-too-large' }
  return { ok: true, events: missed, resync: false }
}
