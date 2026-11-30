/**
 * Session lifetime, the warning, the request decision and the list (PRM-350, PRM-353, PRM-354,
 * PRM-356). A fake clock throughout: every case is about a moment, not about wall time.
 */
import { describe, expect, it } from 'vitest'
import {
  SESSION_ABSOLUTE_DAYS,
  SESSION_IDLE_DAYS,
  SESSION_LIST_MAX,
  SESSION_PERSISTENT_IDLE_DAYS,
  SESSION_STALE_DAYS,
  SESSION_WARN_MINUTES,
  canEndSession,
  isSessionStale,
  listSessions,
  requestDecision,
  revokedByMembershipRemoval,
  sessionLimits,
  sessionState,
  sessionsToRevoke,
  warnMinutesLeft,
  type AuthSession,
} from '../src/auth/session'

const NOW = Date.parse('2026-06-30T12:00:00.000Z')
const DAY = 86_400_000
const MIN = 60_000

const session = (over: Partial<AuthSession> = {}): AuthSession => ({
  id: 's1',
  actorId: 'a1',
  kind: 'browser',
  deviceLabel: 'Chrome on Windows',
  region: 'Cairo',
  createdAt: new Date(NOW - 2 * DAY).toISOString(),
  lastSeenAt: new Date(NOW - MIN).toISOString(),
  absoluteExpiresAt: new Date(NOW - 2 * DAY + SESSION_ABSOLUTE_DAYS * DAY).toISOString(),
  revokedAt: null,
  revokedReason: null,
  persistent: false,
  ...over,
})

describe('limits', () => {
  it('uses the proposal defaults', () => {
    expect(SESSION_ABSOLUTE_DAYS).toBe(30)
    expect(SESSION_IDLE_DAYS).toEqual({ browser: 14, mobile: 90 })
    expect(SESSION_WARN_MINUTES).toBe(5)
  })

  it('caps a workspace shortening and ignores an attempt to lengthen', () => {
    expect(sessionLimits({ kind: 'browser', workspaceIdleDays: 3 }).idleDays).toBe(3)
    expect(sessionLimits({ kind: 'browser', workspaceIdleDays: 365 }).idleDays).toBe(14)
    // The spec's mobile idle window (90 days) is longer than the absolute limit, so the
    // effective window is the absolute one; a shorter workspace value still applies first.
    expect(sessionLimits({ kind: 'mobile', workspaceIdleDays: 60 }).idleDays).toBe(
      SESSION_ABSOLUTE_DAYS,
    )
    expect(sessionLimits({ kind: 'mobile', workspaceIdleDays: 10 }).idleDays).toBe(10)
  })

  it('raises the idle window when the person stays signed in, never past the absolute limit', () => {
    expect(sessionLimits({ kind: 'browser', persistent: true }).idleDays).toBe(
      SESSION_PERSISTENT_IDLE_DAYS.browser,
    )
    expect(sessionLimits({ kind: 'browser', persistent: true }).idleDays).toBeGreaterThan(
      SESSION_IDLE_DAYS.browser,
    )
    expect(sessionLimits({ kind: 'mobile', persistent: true }).idleDays).toBeLessThanOrEqual(
      SESSION_ABSOLUTE_DAYS,
    )
    expect(sessionLimits({ kind: 'browser', persistent: true }).absoluteDays).toBe(
      SESSION_ABSOLUTE_DAYS,
    )
  })
})

describe('state and the request decision', () => {
  it('keeps a session active inside both windows', () => {
    expect(sessionState(session(), NOW)).toBe('active')
    expect(requestDecision(session(), NOW)).toEqual({ allow: true, touch: true })
  })

  it('expires on idleness, and a read resets the idle clock', () => {
    const idle = session({ lastSeenAt: new Date(NOW - 15 * DAY).toISOString() })
    expect(sessionState(idle, NOW)).toBe('expired')
    const touched = { ...idle, lastSeenAt: new Date(NOW).toISOString() }
    expect(sessionState(touched, NOW)).toBe('active')
  })

  it('expires at the absolute limit even when active every hour', () => {
    const old = session({
      createdAt: new Date(NOW - 31 * DAY).toISOString(),
      absoluteExpiresAt: new Date(NOW - DAY).toISOString(),
      lastSeenAt: new Date(NOW - MIN).toISOString(),
    })
    expect(sessionState(old, NOW)).toBe('expired')
  })

  it('refuses a revoked session on the next request and keeps the return path', () => {
    const revoked = session({ revokedAt: new Date(NOW - 1000).toISOString() })
    expect(requestDecision(revoked, NOW, '/notes/42')).toEqual({
      allow: false,
      reason: 'revoked',
      signIn: true,
      returnPath: '/notes/42',
    })
  })

  it('says why an expired request was refused', () => {
    const expired = session({ absoluteExpiresAt: new Date(NOW - 1).toISOString() })
    expect(requestDecision(expired, NOW)).toMatchObject({ allow: false, reason: 'expired' })
  })
})

describe('the warning', () => {
  it('appears inside the last five minutes of idleness', () => {
    const near = session({ lastSeenAt: new Date(NOW - (14 * DAY - 3 * MIN)).toISOString() })
    expect(warnMinutesLeft(near, NOW)).toBe(3)
  })

  it('stays quiet earlier and after expiry', () => {
    expect(warnMinutesLeft(session(), NOW)).toBeNull()
    const gone = session({ lastSeenAt: new Date(NOW - 20 * DAY).toISOString() })
    expect(warnMinutesLeft(gone, NOW)).toBeNull()
  })
})

describe('the list', () => {
  it('marks the current session by id, not by device', () => {
    const list = listSessions(
      [
        session({ id: 's1' }),
        session({
          id: 's2',
          deviceLabel: 'Chrome on Windows',
          lastSeenAt: new Date(NOW - 2 * MIN).toISOString(),
        }),
      ],
      's2',
      NOW,
    )
    expect(list.rows.find((r) => r.id === 's2')?.current).toBe(true)
    expect(list.rows.find((r) => r.id === 's1')?.current).toBe(false)
  })

  it('sorts newest first and stale sessions last', () => {
    const stale = session({
      id: 'old',
      lastSeenAt: new Date(NOW - (SESSION_STALE_DAYS + 1) * DAY).toISOString(),
    })
    const fresh = session({ id: 'new', lastSeenAt: new Date(NOW - MIN).toISOString() })
    const middle = session({ id: 'mid', lastSeenAt: new Date(NOW - DAY).toISOString() })
    const list = listSessions([stale, fresh, middle], 'new', NOW)
    expect(list.rows.map((r) => r.id)).toEqual(['new', 'mid', 'old'])
    expect(list.rows[2]!.stale).toBe(true)
  })

  it('caps at fifty rows and says there are more', () => {
    const many = Array.from({ length: SESSION_LIST_MAX + 3 }, (_, i) =>
      session({ id: `s${i}`, lastSeenAt: new Date(NOW - i * MIN).toISOString() }),
    )
    const list = listSessions(many, null, NOW)
    expect(list.rows).toHaveLength(SESSION_LIST_MAX)
    expect(list.capped).toBe(true)
    expect(list.total).toBe(SESSION_LIST_MAX + 3)
  })

  it('shows a session whose id is not in the list as unmarked', () => {
    const list = listSessions([session({ id: 's1' })], 'other', NOW)
    expect(list.currentId).toBeNull()
    expect(list.rows[0]!.current).toBe(false)
  })

  it('treats no activity for thirty days as stale', () => {
    const quiet = session({ lastSeenAt: new Date(NOW - SESSION_STALE_DAYS * DAY).toISOString() })
    expect(isSessionStale(quiet, NOW)).toBe(true)
    expect(isSessionStale(session(), NOW)).toBe(false)
  })
})

describe('ending sessions', () => {
  it('lets only the owner end a session', () => {
    expect(canEndSession(session({ actorId: 'a1' }), 'a1')).toBe(true)
    expect(canEndSession(session({ actorId: 'a2' }), 'a1')).toBe(false)
  })

  it('ends all others but keeps the current one', () => {
    const sessions = [
      session({ id: 'keep' }),
      session({ id: 'x' }),
      session({ id: 'y' }),
      session({ id: 'gone', revokedAt: new Date(NOW - DAY).toISOString() }),
      session({ id: 'theirs', actorId: 'a2' }),
    ]
    expect(sessionsToRevoke(sessions, 'a1', 'keep').sort()).toEqual(['x', 'y'])
  })

  it('ends the sessions of a removed member in that workspace only', () => {
    const sessions = [session({ id: 'w1' }), session({ id: 'w2' })]
    expect(revokedByMembershipRemoval(sessions, ['w1'])).toEqual(['w1'])
  })
})
