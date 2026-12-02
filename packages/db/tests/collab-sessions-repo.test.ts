/**
 * Collaboration session rows (spec 09 COL-004, COL-086, COL-1284): one open session per page, a close
 * that records why, and a cursor compare that does not need a scan. The rules themselves are tested in
 * `packages/core/tests/collab-sessions.test.ts`; this file proves the storage follows them.
 */
import { describe, expect, it } from 'vitest'
import Database from 'better-sqlite3'
import { drizzle } from 'drizzle-orm/better-sqlite3'
import * as schema from '../src/schema'
import { ensureSchemaTables } from '../src/schema-ddl'
import { MIGRATIONS, runMigrations } from '../src/migrations'
import type { LearningHubDB, RawSqliteHandle } from '../src/index'
import {
  bumpLastSeq,
  catchUpFrom,
  closeSessionIfEnded,
  listOpenSessions,
  openSession,
  openSessionFor,
} from '../src/repos/collab-sessions'
import { upsertHeartbeat } from '../src/repos/page-presence'

const T0 = Date.parse('2026-12-02T18:00:00.000Z')
const GRACE = 15 * 60_000
const STALE = GRACE * 24

function createDb() {
  const sqlite = new Database(':memory:')
  sqlite.pragma('foreign_keys = ON')
  const raw = sqlite as unknown as RawSqliteHandle
  ensureSchemaTables(raw)
  runMigrations(raw, MIGRATIONS)
  return { sqlite, db: drizzle(sqlite, { schema }) as unknown as LearningHubDB }
}

describe('openSession', () => {
  it('opens one session per page and joins the running one on a second call', () => {
    const { db } = createDb()
    const first = openSession({ id: 's1', pageId: 'p1', openedBy: 'u1', now: T0 }, { db })
    expect(first.ok).toBe(true)
    if (first.ok) expect(first.session.id).toBe('s1')

    const second = openSession({ id: 's2', pageId: 'p1', openedBy: 'u2', now: T0 + 1000 }, { db })
    expect(second.ok).toBe(true)
    if (second.ok) {
      expect(second.session.id).toBe('s1')
      expect(second.session.openedBy).toBe('u1')
    }
    expect(openSessionFor('p1', { db })?.id).toBe('s1')
    expect(listOpenSessions(10, { db })).toHaveLength(1)
  })

  it('refuses to open a session on a deleted page and says why', () => {
    const { db } = createDb()
    const result = openSession(
      { id: 's1', pageId: 'p1', openedBy: 'u1', pageDeleted: true, now: T0 },
      { db },
    )
    expect(result).toEqual({ ok: false, reason: 'page-deleted' })
    expect(openSessionFor('p1', { db })).toBeNull()
  })
})

describe('closeSessionIfEnded', () => {
  it('records the owner close, and is idempotent on a second call', () => {
    const { db } = createDb()
    openSession({ id: 's1', pageId: 'p1', openedBy: 'u1', now: T0 }, { db })
    expect(
      closeSessionIfEnded({ sessionId: 's1', ownerClosed: true, now: T0 + 5000 }, { db }),
    ).toBe('closed-by-owner')
    expect(
      closeSessionIfEnded({ sessionId: 's1', ownerClosed: true, now: T0 + 6000 }, { db }),
    ).toBe('closed-by-owner')
    expect(openSessionFor('p1', { db })).toBeNull()
    expect(listOpenSessions(10, { db })).toHaveLength(0)
  })

  it('closes an empty session only after the grace period', () => {
    const { db } = createDb()
    openSession({ id: 's1', pageId: 'p1', openedBy: 'u1', now: T0 }, { db })
    expect(closeSessionIfEnded({ sessionId: 's1', now: T0 + 1000 }, { db })).toBeNull()
    expect(closeSessionIfEnded({ sessionId: 's1', now: T0 + GRACE }, { db })).toBe('empty')
  })

  it('keeps a session open while a tab is still beating', () => {
    const { db } = createDb()
    openSession({ id: 's1', pageId: 'p1', openedBy: 'u1', now: T0 }, { db })
    upsertHeartbeat(
      { pageId: 'p1', userId: 'u1', deviceId: 'd1', tabId: 't1', state: 'active' },
      { db, now: T0 + GRACE },
    )
    expect(closeSessionIfEnded({ sessionId: 's1', now: T0 + GRACE + 1000 }, { db })).toBeNull()
  })

  it('expires a stale session that still has a live tab', () => {
    const { db } = createDb()
    openSession({ id: 's1', pageId: 'p1', openedBy: 'u1', now: T0 }, { db })
    upsertHeartbeat(
      { pageId: 'p1', userId: 'u1', deviceId: 'd1', tabId: 't1', state: 'active' },
      { db, now: T0 + STALE },
    )
    expect(closeSessionIfEnded({ sessionId: 's1', now: T0 + STALE + 1 }, { db })).toBe('expired')
  })

  it('answers null for a session that does not exist', () => {
    const { db } = createDb()
    expect(closeSessionIfEnded({ sessionId: 'nope', now: T0 }, { db })).toBeNull()
  })
})

describe('bumpLastSeq and catchUpFrom', () => {
  it('keeps the highest sequence a session reached, never a lower one', () => {
    const { db } = createDb()
    const opened = openSession({ id: 's1', pageId: 'p1', openedBy: 'u1', now: T0 }, { db })
    expect(opened.ok).toBe(true)
    bumpLastSeq('s1', 12, { db })
    bumpLastSeq('s1', 7, { db })
    expect(openSessionFor('p1', { db })?.lastSeq).toBe(12)
  })

  it('replays what came after the cursor and refuses a gap over the cap', () => {
    const events = Array.from({ length: 5 }, (_, index) => ({
      seq: index + 1,
      kind: 'op',
      at: T0 + index,
    }))
    const result = catchUpFrom(events, 3)
    expect(result.ok).toBe(true)
    if (result.ok) expect(result.events.map((event) => event.seq)).toEqual([4, 5])

    const many = Array.from({ length: 501 }, (_, index) => ({
      seq: index + 1,
      kind: 'op',
      at: T0 + index,
    }))
    expect(catchUpFrom(many, 0)).toEqual({ ok: false, reason: 'gap-too-large' })
  })
})
