import { describe, expect, it } from 'vitest'

import {
  CATCH_UP_MAX_EVENTS,
  PRESENCE_AWAY_AFTER_MS,
  PRESENCE_EXPIRE_AFTER_MS,
  PRESENCE_IDLE_AFTER_MS,
  SESSION_EMPTY_CLOSE_AFTER_MS,
  catchUp,
  joinSession,
  presentPeople,
  presenceState,
  sessionCloseReason,
  type PresenceRow,
} from '../src/collab-presence'

const T0 = Date.parse('2026-12-02T18:00:00.000Z')

function row(over: Partial<PresenceRow> = {}): PresenceRow {
  return {
    sessionId: 's1',
    userId: 'u1',
    deviceId: 'd1',
    tabId: 't1',
    lastSeenAt: T0,
    leftAt: null,
    ...over,
  }
}

describe('COL-002 presence states', () => {
  it('ages a tab from active through idle and away to gone, on the clock alone', () => {
    expect(presenceState(row(), T0)).toBe('active')
    expect(presenceState(row(), T0 + PRESENCE_IDLE_AFTER_MS)).toBe('idle')
    expect(presenceState(row(), T0 + PRESENCE_AWAY_AFTER_MS)).toBe('away')
    expect(presenceState(row(), T0 + PRESENCE_EXPIRE_AFTER_MS)).toBe('left')
  })

  it('never brings a tab that said goodbye back by aging', () => {
    expect(presenceState(row({ leftAt: T0 + 1000 }), T0 + 1000)).toBe('left')
    expect(presenceState(row({ leftAt: T0 + 1000 }), T0)).toBe('left')
  })
})

describe('COL-083 the presence list is one row per person', () => {
  it('collapses two tabs of one person into their strongest state', () => {
    const people = presentPeople(
      [row({ tabId: 't1', lastSeenAt: T0 }), row({ tabId: 't2', lastSeenAt: T0 - PRESENCE_AWAY_AFTER_MS })],
      T0,
    )
    expect(people).toHaveLength(1)
    expect(people[0]!.state).toBe('active')
    expect(people[0]!.tabs).toBe(2)
  })

  it('drops a person whose every tab has expired, and keeps the person who is still there', () => {
    const people = presentPeople(
      [
        row({ userId: 'gone', lastSeenAt: T0 - PRESENCE_EXPIRE_AFTER_MS - 1 }),
        row({ userId: 'here', lastSeenAt: T0 }),
      ],
      T0,
    )
    expect(people.map((person) => person.userId)).toEqual(['here'])
  })
})

describe('COL-004 joining a session', () => {
  it('refuses a deleted page before anything else, and says which refusal it was', () => {
    expect(
      joinSession({ closedAt: T0, startedAt: T0, pageDeleted: true }, T0 + 1000),
    ).toEqual({ ok: false, reason: 'page-deleted' })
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
})

describe('COL-1284 why a session ended', () => {
  const session = { closedAt: null, startedAt: T0, pageDeleted: false }

  it('reports the owner close first, then the page, then empty, then age', () => {
    expect(
      sessionCloseReason({ session, rows: [], now: T0, ownerClosed: true }),
    ).toBe('closed-by-owner')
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

  it('tells a client that is ahead of the server to resync rather than trusting its cursor', () => {
    const result = catchUp(events, 99)
    expect(result.ok).toBe(true)
    if (result.ok) {
      expect(result.events).toEqual([])
      expect(result.resync).toBe(true)
    }
  })
})
