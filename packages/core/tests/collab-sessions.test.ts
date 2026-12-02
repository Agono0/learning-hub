import { describe, expect, it } from 'vitest'

import {
  CATCH_UP_MAX_EVENTS,
  SESSION_EMPTY_CLOSE_AFTER_MS,
  SESSION_STALE_AFTER_MS,
  catchUp,
  joinSession,
  sessionCloseReason,
  tabIsLive,
  type PresenceRow,
} from '../src/collab-presence'
import { EXPIRE_AFTER_MS } from '../src/collab-presence/state'

const T0 = Date.parse('2026-12-02T18:00:00.000Z')

function row(over: Partial<PresenceRow> = {}): PresenceRow {
  return {
    userId: 'u1',
    deviceId: 'd1',
    tabId: 't1',
    lastSeenAt: T0,
    leftAt: null,
    ...over,
  }
}

describe('COL-004 joining a session', () => {
  it('refuses a deleted page before anything else, and says which refusal it was', () => {
    expect(joinSession({ closedAt: T0, startedAt: T0, pageDeleted: true }, T0 + 1000)).toEqual({
      ok: false,
      reason: 'page-deleted',
    })
    expect(joinSession({ closedAt: T0, startedAt: T0, pageDeleted: false }, T0 + 1000)).toEqual({
      ok: false,
      reason: 'session-closed',
    })
  })

  it('joins an open session and reports when', () => {
    expect(joinSession({ closedAt: null, startedAt: T0, pageDeleted: false }, T0 + 500)).toEqual({
      ok: true,
      joinedAt: T0 + 500,
    })
  })

  it('refuses a session older than its stale window, and allows one just inside it', () => {
    expect(
      joinSession(
        { closedAt: null, startedAt: T0, pageDeleted: false },
        T0 + SESSION_STALE_AFTER_MS,
      ),
    ).toEqual({ ok: true, joinedAt: T0 + SESSION_STALE_AFTER_MS })
    expect(
      joinSession(
        { closedAt: null, startedAt: T0, pageDeleted: false },
        T0 + SESSION_STALE_AFTER_MS + 1,
      ),
    ).toEqual({ ok: false, reason: 'session-expired' })
  })
})

describe('COL-1284 why a session ended', () => {
  const session = { closedAt: null, startedAt: T0, pageDeleted: false }

  it('reports the owner close first, then the page, then empty, then age', () => {
    expect(sessionCloseReason({ session, rows: [], now: T0, ownerClosed: true })).toBe(
      'closed-by-owner',
    )
    expect(
      sessionCloseReason({
        session: { ...session, pageDeleted: true },
        rows: [],
        now: T0,
        ownerClosed: false,
      }),
    ).toBe('page-deleted')
  })

  it('calls a session empty only after the grace period with no live tab', () => {
    const rows = [row({ lastSeenAt: T0 })]
    expect(sessionCloseReason({ session, rows, now: T0 + 1000, ownerClosed: false })).toBeNull()
    expect(
      sessionCloseReason({
        session,
        rows,
        now: T0 + SESSION_EMPTY_CLOSE_AFTER_MS,
        ownerClosed: false,
      }),
    ).toBe('empty')
  })

  it('keeps running while one tab is still live', () => {
    const rows = [row({ lastSeenAt: T0 + SESSION_EMPTY_CLOSE_AFTER_MS })]
    expect(
      sessionCloseReason({
        session,
        rows,
        now: T0 + SESSION_EMPTY_CLOSE_AFTER_MS,
        ownerClosed: false,
      }),
    ).toBeNull()
  })

  it('counts a tab that said goodbye as gone even inside the grace period', () => {
    const rows = [row({ lastSeenAt: T0, leftAt: T0 + 10 })]
    expect(tabIsLive(rows[0]!, T0 + 20)).toBe(false)
    expect(
      sessionCloseReason({
        session,
        rows,
        now: T0 + SESSION_EMPTY_CLOSE_AFTER_MS,
        ownerClosed: false,
      }),
    ).toBe('empty')
  })

  it('does not close a session that is already closed', () => {
    expect(
      sessionCloseReason({
        session: { ...session, closedAt: T0 + 5 },
        rows: [],
        now: T0 + SESSION_EMPTY_CLOSE_AFTER_MS,
        ownerClosed: false,
      }),
    ).toBeNull()
  })

  it('expires a stale session that still has a beating tab', () => {
    const now = T0 + SESSION_STALE_AFTER_MS + 1
    const rows = [row({ lastSeenAt: now })]
    expect(sessionCloseReason({ session, rows, now, ownerClosed: false })).toBe('expired')
  })

  it('uses the presence expiry for liveness, not a second number', () => {
    expect(tabIsLive(row({ lastSeenAt: T0 }), T0 + EXPIRE_AFTER_MS - 1)).toBe(true)
    expect(tabIsLive(row({ lastSeenAt: T0 }), T0 + EXPIRE_AFTER_MS)).toBe(false)
  })
})

describe('COL-086 catch-up after a reconnect', () => {
  const events = Array.from({ length: 10 }, (_, index) => ({
    seq: index + 1,
    kind: 'op',
    at: T0 + index,
  }))

  it('returns only what came after the cursor', () => {
    const result = catchUp(events, 7)
    expect(result.ok).toBe(true)
    if (result.ok) expect(result.events.map((event) => event.seq)).toEqual([8, 9, 10])
  })

  it('refuses a gap larger than the cap instead of truncating it', () => {
    const many = Array.from({ length: CATCH_UP_MAX_EVENTS + 1 }, (_, index) => ({
      seq: index + 1,
      kind: 'op',
      at: T0 + index,
    }))
    expect(catchUp(many, 0)).toEqual({ ok: false, reason: 'gap-too-large' })
  })

  it('replays exactly the cap and no more', () => {
    const many = Array.from({ length: CATCH_UP_MAX_EVENTS }, (_, index) => ({
      seq: index + 1,
      kind: 'op',
      at: T0 + index,
    }))
    const result = catchUp(many, 0)
    expect(result.ok).toBe(true)
    if (result.ok) expect(result.events).toHaveLength(CATCH_UP_MAX_EVENTS)
  })

  it('tells a client that is ahead of the server to resync rather than trusting its cursor', () => {
    const result = catchUp(events, 99)
    expect(result.ok).toBe(true)
    if (result.ok) {
      expect(result.events).toEqual([])
      expect(result.resync).toBe(true)
    }
  })
})
