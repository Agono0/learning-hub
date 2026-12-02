/**
 * Page session lifecycle (spec 09-collaboration, COL-004, COL-086, COL-1284).
 *
 * `presence_sessions` answers "who is in this page right now", one row per tab. It cannot answer "did
 * this session happen, and why did it end", which is what makes an end reason a fact instead of a set
 * of rows that stopped beating. These are the rules for the session itself:
 *
 *   - A join is allowed while the session is open, its page still exists and it has not gone stale. A
 *     refusal names which of the three it was, so "this ended" and "this page is gone" read as
 *     different sentences to the person (COL-004).
 *   - A session ends for one stated reason, in a fixed order: the owner closed it, the page was
 *     deleted, no tab has been live for a grace period, or it aged out (COL-1284). An end with no
 *     reason is the thing that makes a bug unreportable.
 *   - A reconnect is a cursor read, not a re-send, and a gap larger than the cap is refused rather
 *     than truncated, because a client that silently missed 400 events looks exactly like a client
 *     that has them (COL-086).
 *
 * Presence states themselves live in `./state`. A tab is live here when it has not said goodbye and
 * has not expired by the same `isExpired` the presence list uses, so the tree keeps one expiry number.
 */
import { isExpired } from './state'

/** COL-1284: how long a session with no live tab keeps running before it is closed as empty. */
export const SESSION_EMPTY_CLOSE_AFTER_MS = 15 * 60_000

/** COL-1284: a session this old is stale whatever its tabs say; one day of the empty grace period. */
export const SESSION_STALE_AFTER_MS = SESSION_EMPTY_CLOSE_AFTER_MS * 24

/** COL-086: the largest gap a catch-up will replay; beyond it the client must resync. */
export const CATCH_UP_MAX_EVENTS = 500

/** A tab of a page session. `TabRow` in `./state` carries its state; this needs only its liveness. */
export interface PresenceRow {
  readonly userId: string
  readonly deviceId: string
  readonly tabId: string
  readonly lastSeenAt: number
  /** Set when the tab said goodbye; such a tab is never live again, whatever the clock says. */
  readonly leftAt: number | null
}

/** True while a tab counts as present: it has not left and it has not expired. */
export function tabIsLive(row: Pick<PresenceRow, 'lastSeenAt' | 'leftAt'>, now: number): boolean {
  return row.leftAt === null && !isExpired(row.lastSeenAt, now)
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

/**
 * COL-004: whether a person may join this session, and which refusal if not. The order is stated: a
 * deleted page wins over a closed session, because a person asking about a page that is gone should be
 * told that rather than that a session ended.
 */
export function joinSession(session: SessionFacts, now: number): JoinResult {
  if (session.pageDeleted) return { ok: false, reason: 'page-deleted' }
  if (session.closedAt !== null) return { ok: false, reason: 'session-closed' }
  if (now - session.startedAt > SESSION_STALE_AFTER_MS) {
    return { ok: false, reason: 'session-expired' }
  }
  return { ok: true, joinedAt: now }
}

export type CloseReason = 'closed-by-owner' | 'page-deleted' | 'empty' | 'expired'

export interface SessionCloseInput {
  readonly session: SessionFacts
  readonly rows: readonly PresenceRow[]
  readonly now: number
  /** The owner closed it on purpose; that wins over every other reason. */
  readonly ownerClosed: boolean
  /** Override for the empty grace period, for tests and for a page with a shorter rule. */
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
  const live = input.rows.filter((row) => tabIsLive(row, input.now))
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
 * COL-086: what a client that reconnects with `cursor` has missed. A gap larger than `maxEvents` is
 * refused with `gap-too-large` rather than truncated, and a cursor ahead of the server is a resync,
 * not an empty catch-up: both cases are the client's cue to reload state instead of trusting its own.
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
