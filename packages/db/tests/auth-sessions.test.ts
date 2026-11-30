/**
 * Session rows against a real database (PRM-350, PRM-353, PRM-354, PRM-356): the two clocks, the
 * touch that resets only the idle one, revocation, ending all others, and the stay-signed-in
 * flag. The decisions themselves are unit tested in core; here it is the rows.
 */
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { beforeAll, describe, expect, it } from 'vitest'
import {
  getSession,
  initDb,
  listUserSessions,
  revokeOtherSessions,
  revokeSession,
  setSessionPersistent,
  startSession,
  touchSession,
  type LearningHubDB,
} from '../src/index'

let db: LearningHubDB
const NOW = '2026-06-30T12:00:00.000Z'
const DAY = 86_400_000
let seq = 0
const newId = () => `sess-${++seq}`

beforeAll(async () => {
  db = await initDb({ path: join(mkdtempSync(join(tmpdir(), 'lh-auth-sessions-')), 's.db') })
})

describe('start', () => {
  it('stores the label, kind, region and both clocks', () => {
    const s = startSession(
      {
        id: 'start-1',
        actorId: 'a1',
        kind: 'browser',
        deviceLabel: '  Chrome on Windows  ',
        region: 'Cairo',
      },
      { db, now: NOW },
    )
    expect(s.deviceLabel).toBe('Chrome on Windows')
    expect(s.kind).toBe('browser')
    expect(s.region).toBe('Cairo')
    expect(s.createdAt).toBe(NOW)
    expect(s.lastSeenAt).toBe(NOW)
    expect(Date.parse(s.absoluteExpiresAt) - Date.parse(NOW)).toBe(30 * DAY)
    expect(s.revokedAt).toBeNull()
    expect(s.persistent).toBe(false)
  })

  it('falls back to the kind when the label is blank', () => {
    const s = startSession(
      { id: 'start-2', actorId: 'a1', kind: 'mobile', deviceLabel: '   ' },
      { db, now: NOW },
    )
    expect(s.deviceLabel).toBe('mobile')
  })

  it('generates an id when none is given', () => {
    const s = startSession(
      { actorId: 'a9', kind: 'browser', deviceLabel: 'Safari' },
      { db, now: NOW, newId },
    )
    expect(s.id).toMatch(/^sess-/)
    expect(getSession(s.id, { db })?.actorId).toBe('a9')
  })
})

describe('touch', () => {
  it('moves the idle clock and leaves the absolute one alone', () => {
    const s = startSession(
      { id: 'touch-1', actorId: 'a2', kind: 'browser', deviceLabel: 'Firefox' },
      { db, now: NOW },
    )
    const later = new Date(Date.parse(NOW) + 5 * DAY).toISOString()
    const touched = touchSession('touch-1', { db, now: later })!
    expect(touched.lastSeenAt).toBe(later)
    expect(touched.absoluteExpiresAt).toBe(s.absoluteExpiresAt)
  })

  it('does not move a revoked session', () => {
    startSession(
      { id: 'touch-2', actorId: 'a3', kind: 'browser', deviceLabel: 'Edge' },
      { db, now: NOW },
    )
    revokeSession({ sessionId: 'touch-2', actorId: 'a3' }, { db, now: NOW })
    const later = new Date(Date.parse(NOW) + DAY).toISOString()
    const after = touchSession('touch-2', { db, now: later })!
    expect(after.lastSeenAt).toBe(NOW)
  })

  it('returns null for a session that does not exist', () => {
    expect(touchSession('nope', { db, now: NOW })).toBeNull()
  })
})

describe('revoke', () => {
  it('stamps the time and the reason, and keeps the row', () => {
    startSession(
      { id: 'rev-1', actorId: 'a4', kind: 'mobile', deviceLabel: 'Instinct for iPhone' },
      { db, now: NOW },
    )
    const out = revokeSession({ sessionId: 'rev-1', actorId: 'a4' }, { db, now: NOW })
    expect(out.revokedAt).toBe(NOW)
    const row = getSession('rev-1', { db })!
    expect(row.revokedAt).toBe(NOW)
    expect(row.revokedReason).toBe('ended')
    expect(listUserSessions('a4', { db })).toHaveLength(1)
  })

  it('keeps the first revocation when it is repeated', () => {
    startSession(
      { id: 'rev-2', actorId: 'a5', kind: 'browser', deviceLabel: 'Chrome' },
      { db, now: NOW },
    )
    revokeSession({ sessionId: 'rev-2', actorId: 'a5' }, { db, now: NOW })
    const later = new Date(Date.parse(NOW) + DAY).toISOString()
    const again = revokeSession({ sessionId: 'rev-2', actorId: 'a5' }, { db, now: later })
    expect(again.revokedAt).toBe(NOW)
    expect(getSession('rev-2', { db })!.revokedAt).toBe(NOW)
  })

  it('refuses someone who is not the owner', () => {
    startSession(
      { id: 'rev-3', actorId: 'a6', kind: 'browser', deviceLabel: 'Chrome' },
      { db, now: NOW },
    )
    expect(() => revokeSession({ sessionId: 'rev-3', actorId: 'a7' }, { db, now: NOW })).toThrow(
      /owner/,
    )
    expect(getSession('rev-3', { db })!.revokedAt).toBeNull()
  })

  it('refuses a session that does not exist', () => {
    expect(() => revokeSession({ sessionId: 'ghost', actorId: 'a6' }, { db, now: NOW })).toThrow(
      /does not exist/,
    )
  })
})

describe('revoke others', () => {
  it('keeps the current session and counts the rest', () => {
    for (const id of ['keep', 'o1', 'o2']) {
      startSession({ id, actorId: 'a8', kind: 'browser', deviceLabel: id }, { db, now: NOW, newId })
    }
    const out = revokeOtherSessions({ actorId: 'a8', keepSessionId: 'keep' }, { db, now: NOW })
    expect(out.revoked.sort()).toEqual(['o1', 'o2'])
    expect(getSession('keep', { db })!.revokedAt).toBeNull()
    expect(getSession('o1', { db })!.revokedReason).toBe('all_others')
  })

  it('leaves another person untouched', () => {
    startSession(
      { id: 'mine', actorId: 'b1', kind: 'browser', deviceLabel: 'Chrome' },
      { db, now: NOW },
    )
    startSession(
      { id: 'theirs', actorId: 'b2', kind: 'browser', deviceLabel: 'Chrome' },
      { db, now: NOW },
    )
    revokeOtherSessions({ actorId: 'b1', keepSessionId: 'mine' }, { db, now: NOW })
    expect(getSession('theirs', { db })!.revokedAt).toBeNull()
  })

  it('does nothing when the only session is the current one', () => {
    startSession(
      { id: 'alone', actorId: 'b3', kind: 'browser', deviceLabel: 'Chrome' },
      { db, now: NOW },
    )
    expect(
      revokeOtherSessions({ actorId: 'b3', keepSessionId: 'alone' }, { db, now: NOW }),
    ).toEqual({ revoked: [] })
  })
})

describe('stay signed in', () => {
  it('stores the choice on the session without touching the clocks', () => {
    const s = startSession(
      { id: 'p1', actorId: 'c1', kind: 'browser', deviceLabel: 'Chrome' },
      { db, now: NOW },
    )
    const after = setSessionPersistent({ sessionId: 'p1', actorId: 'c1', persistent: true }, { db })
    expect(after.persistent).toBe(true)
    expect(after.absoluteExpiresAt).toBe(s.absoluteExpiresAt)
    expect(after.lastSeenAt).toBe(s.lastSeenAt)
  })

  it('refuses someone who is not the owner', () => {
    startSession(
      { id: 'p2', actorId: 'c2', kind: 'browser', deviceLabel: 'Chrome' },
      { db, now: NOW },
    )
    expect(() =>
      setSessionPersistent({ sessionId: 'p2', actorId: 'c3', persistent: true }, { db }),
    ).toThrow(/owner/)
  })
})

describe('list', () => {
  it('returns one person’s sessions newest use first', () => {
    const base = Date.parse(NOW)
    startSession(
      { id: 'l1', actorId: 'd1', kind: 'browser', deviceLabel: 'old' },
      { db, now: new Date(base - 2 * DAY).toISOString() },
    )
    startSession(
      { id: 'l2', actorId: 'd1', kind: 'browser', deviceLabel: 'new' },
      { db, now: new Date(base).toISOString() },
    )
    startSession(
      { id: 'l3', actorId: 'd2', kind: 'browser', deviceLabel: 'other person' },
      { db, now: new Date(base).toISOString() },
    )
    const rows = listUserSessions('d1', { db })
    expect(rows.map((r) => r.id)).toEqual(['l2', 'l1'])
  })
})
