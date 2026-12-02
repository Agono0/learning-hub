/**
 * Sync history retention (spec 26 LSYN-030, folder 41 storage pressure).
 *
 * The properties that matter: old rows go, the newest rows never do, a cutoff is judged on the row's
 * own timestamp, and the sweep says how much it removed. A retention rule that quietly ate the
 * window a listener resumes from would be worse than the growth it prevents.
 */
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { beforeAll, describe, expect, it } from 'vitest'
import { initDb, type LearningHubDB } from '../src/index'
import { appendSyncEvents, newestSyncEventSeq, readSyncEvents } from '../src/repos/sync-events'
import { recordSyncSession, listSyncSessions } from '../src/repos/sync-sessions'
import {
  pruneSyncEvents,
  pruneSyncHistory,
  syncStorageReport,
  SYNC_EVENT_RETENTION_MS,
  SYNC_SESSION_RETENTION_MS,
} from '../src/repos/sync-retention'

const DAY = 24 * 60 * 60 * 1000
const NOW = 1_800_000_000_000

let db: LearningHubDB

beforeAll(async () => {
  db = await initDb({ path: join(mkdtempSync(join(tmpdir(), 'lh-sync-retention-')), 'r.db') })
})

function seedEvents(count: number, at: (n: number) => number) {
  appendSyncEvents(
    Array.from({ length: count }, (_, index) => ({
      id: `evt-${at(index)}-${index}`,
      kind: 'remote_change',
      subjectTable: 'notes',
      subjectId: `note-${index}`,
      changed: [],
      peerId: 'peer-a',
      hlc: at(index),
      at: at(index),
    })),
    { db },
  )
}

describe('pruneSyncEvents', () => {
  it('deletes rows past the window and leaves the recent ones alone', () => {
    const before = newestSyncEventSeq({ db })
    seedEvents(6, (n) => NOW - 60 * DAY + n) // all old
    seedEvents(4, (n) => NOW - n) // all recent

    const result = pruneSyncEvents({
      db,
      now: NOW,
      olderThanMs: SYNC_EVENT_RETENTION_MS,
      keepNewest: 0,
    })

    expect(result.deleted).toBe(6)
    expect(result.cutoff).toBe(NOW - SYNC_EVENT_RETENTION_MS)
    const left = readSyncEvents({ db, limit: 200 }).events
    expect(left).toHaveLength(4)
    // The recent rows are exactly the ones that survived.
    expect(left.every((row) => row.at > result.cutoff)).toBe(true)
    expect(newestSyncEventSeq({ db })).toBe(before + 10)
  })

  it('never cuts into the newest keepNewest, even when every row is old', async () => {
    const fresh = await initDb({
      path: join(mkdtempSync(join(tmpdir(), 'lh-sync-retention-keep-')), 'r.db'),
    })
    appendSyncEvents(
      Array.from({ length: 12 }, (_, index) => ({
        id: `old-${index}`,
        kind: 'remote_change',
        subjectTable: 'notes',
        subjectId: `n-${index}`,
        changed: [],
        hlc: index,
        at: NOW - 400 * DAY + index,
      })),
      { db: fresh },
    )

    const result = pruneSyncEvents({
      db: fresh,
      now: NOW,
      olderThanMs: SYNC_EVENT_RETENTION_MS,
      keepNewest: 5,
    })

    expect(result.deleted).toBe(7)
    expect(result.kept).toBe(5)
    const left = readSyncEvents({ db: fresh, limit: 200 }).events
    expect(left).toHaveLength(5)
    // The five that survived are the newest five; the stream reads oldest first.
    expect(left.map((row) => row.subjectId)).toEqual(['n-7', 'n-8', 'n-9', 'n-10', 'n-11'])
  })

  it('is a no-op when nothing is past the window', () => {
    const result = pruneSyncEvents({
      db,
      now: NOW,
      olderThanMs: SYNC_EVENT_RETENTION_MS,
      keepNewest: 0,
    })
    expect(result.deleted).toBe(0)
  })
})

describe('pruneSyncHistory', () => {
  it('trims both histories and reports what it removed', async () => {
    const local = await initDb({
      path: join(mkdtempSync(join(tmpdir(), 'lh-sync-retention-both-')), 'r.db'),
    })
    appendSyncEvents(
      [
        {
          id: 'ancient',
          kind: 'remote_change',
          subjectTable: 'notes',
          subjectId: 'old-note',
          changed: [],
          hlc: 1,
          at: NOW - 90 * DAY,
        },
      ],
      { db: local },
    )
    recordSyncSession(
      {
        id: 'session-old',
        peerId: 'peer-a',
        transport: 'lan',
        role: 'host',
        state: 'done',
        startedAt: NOW - 200 * DAY,
        endedAt: NOW - 200 * DAY,
      },
      { db: local },
    )
    recordSyncSession(
      {
        id: 'session-new',
        peerId: 'peer-a',
        transport: 'lan',
        role: 'host',
        state: 'done',
        startedAt: NOW - DAY,
        endedAt: NOW - DAY,
      },
      { db: local },
    )

    const result = pruneSyncHistory({ db: local, now: NOW })

    expect(result.events.deleted).toBe(1)
    expect(result.sessionsDeleted).toBe(1)
    expect(listSyncSessions({ db: local }).map((row) => row.id)).toEqual(['session-new'])
  })

  it('uses the documented windows by default', () => {
    expect(SYNC_EVENT_RETENTION_MS).toBe(30 * DAY)
    expect(SYNC_SESSION_RETENTION_MS).toBe(90 * DAY)
  })
})

describe('syncStorageReport', () => {
  it('reports counts and the ends of each history', async () => {
    const local = await initDb({
      path: join(mkdtempSync(join(tmpdir(), 'lh-sync-retention-report-')), 'r.db'),
    })
    appendSyncEvents(
      [
        { id: 'e1', kind: 'remote_change', subjectTable: 'n', subjectId: 'a', hlc: 5, at: 5 },
        { id: 'e2', kind: 'remote_change', subjectTable: 'n', subjectId: 'b', hlc: 9, at: 9 },
      ],
      { db: local },
    )
    recordSyncSession(
      {
        id: 's1',
        peerId: 'peer-a',
        transport: 'lan',
        role: 'guest',
        state: 'failed',
        startedAt: 100,
        endedAt: 200,
        lastErrorCode: 'lan-timeout',
      },
      { db: local },
    )

    const report = syncStorageReport({ db: local })
    expect(report.events).toEqual({ count: 2, oldestAt: 5, newestAt: 9 })
    expect(report.sessions).toEqual({ count: 1, oldestAt: 200, newestAt: 200 })
    expect(report.listeners).toBe(0)
  })

  it('reports null ends for an empty history rather than inventing a row', async () => {
    const local = await initDb({
      path: join(mkdtempSync(join(tmpdir(), 'lh-sync-retention-empty-')), 'r.db'),
    })
    const report = syncStorageReport({ db: local })
    expect(report.events).toEqual({ count: 0, oldestAt: null, newestAt: null })
    expect(report.sessions).toEqual({ count: 0, oldestAt: null, newestAt: null })
  })
})

describe('listenerGapReport', () => {
  it('reports an in-stream cursor, a cursor at the stream start, and an unreadable one', async () => {
    const local = await initDb({
      path: join(mkdtempSync(join(tmpdir(), 'lh-sync-retention-gaps-')), 'r.db'),
    })
    const { writeSyncCursor } = await import('../src/repos/sync-cursors')
    const { listenerGapReport } = await import('../src/repos/sync-retention')

    appendSyncEvents(
      Array.from({ length: 3 }, (_, index) => ({
        id: `gap-${index}`,
        kind: 'remote_change',
        subjectTable: 'notes',
        subjectId: `g-${index}`,
        changed: [],
        hlc: index,
        at: NOW - index,
      })),
      { db: local },
    )

    expect(listenerGapReport({ db: local })).toEqual([])

    writeSyncCursor('at-start', 'seq:1', NOW, { db: local })
    writeSyncCursor('current', 'seq:3', NOW, { db: local })
    writeSyncCursor('broken', 'not-a-cursor', NOW, { db: local })

    const byName = new Map(listenerGapReport({ db: local }).map((gap) => [gap.listener, gap]))
    // Cursor 1 with the stream starting at 1: nothing below the cursor was trimmed, so no gap.
    expect(byName.get('at-start')).toMatchObject({ oldestSeq: 1, behind: false, unreadable: false })
    expect(byName.get('current')).toMatchObject({ behind: false, unreadable: false })
    expect(byName.get('broken')).toMatchObject({ unreadable: true, behind: false })
  })

  it('reports a cursor as behind only once the rows below it are gone', async () => {
    const local = await initDb({
      path: join(mkdtempSync(join(tmpdir(), 'lh-sync-retention-gaps2-')), 'r.db'),
    })
    const { writeSyncCursor } = await import('../src/repos/sync-cursors')
    const { listenerGapReport } = await import('../src/repos/sync-retention')

    appendSyncEvents(
      [
        {
          id: 'old-1',
          kind: 'remote_change',
          subjectTable: 'notes',
          subjectId: 'a',
          changed: [],
          hlc: 1,
          at: NOW - 400 * DAY,
        },
        {
          id: 'old-2',
          kind: 'remote_change',
          subjectTable: 'notes',
          subjectId: 'b',
          changed: [],
          hlc: 2,
          at: NOW - 400 * DAY + 1,
        },
        {
          id: 'new-1',
          kind: 'remote_change',
          subjectTable: 'notes',
          subjectId: 'c',
          changed: [],
          hlc: 3,
          at: NOW - DAY,
        },
      ],
      { db: local },
    )
    writeSyncCursor('held-events', 'seq:1', NOW, { db: local })

    // Nothing trimmed yet: seq 1 is still in the stream, so the cursor is fine.
    expect(listenerGapReport({ db: local })[0]).toMatchObject({ behind: false, oldestSeq: 1 })

    pruneSyncEvents({ db: local, now: NOW, olderThanMs: SYNC_EVENT_RETENTION_MS, keepNewest: 0 })
    // Now the rows below the cursor are gone, and the report says so.
    expect(listenerGapReport({ db: local })[0]).toMatchObject({ behind: true, oldestSeq: 3 })
  })
})

describe('syncActivitySeries', () => {
  it('buckets events and sessions by day, and says zero for a quiet day', async () => {
    const local = await initDb({
      path: join(mkdtempSync(join(tmpdir(), 'lh-sync-retention-activity-')), 'r.db'),
    })
    const { syncActivitySeries } = await import('../src/repos/sync-retention')
    const now = NOW

    appendSyncEvents(
      [
        {
          id: 'today-1',
          kind: 'remote_change',
          subjectTable: 'n',
          subjectId: 'a',
          hlc: 1,
          at: now - 1_000,
        },
        {
          id: 'today-2',
          kind: 'remote_change',
          subjectTable: 'n',
          subjectId: 'b',
          hlc: 2,
          at: now - 2_000,
        },
        {
          id: 'yesterday-1',
          kind: 'remote_change',
          subjectTable: 'n',
          subjectId: 'c',
          hlc: 3,
          at: now - DAY - 1_000,
        },
      ],
      { db: local },
    )
    recordSyncSession(
      {
        id: 'session-today',
        peerId: 'peer-a',
        transport: 'lan',
        role: 'host',
        state: 'done',
        startedAt: now - 3_000,
        endedAt: now - 2_500,
      },
      { db: local },
    )

    const series = syncActivitySeries({ db: local, days: 3, now })
    expect(series).toHaveLength(3)
    expect(series[2]).toMatchObject({ events: 2, sessions: 1 })
    expect(series[1]).toMatchObject({ events: 1, sessions: 0 })
    expect(series[0]).toMatchObject({ events: 0, sessions: 0 })
    expect(series[0].day).toMatch(/^\d{4}-\d{2}-\d{2}$/)
  })

  it('clamps the window and ignores rows outside it', async () => {
    const local = await initDb({
      path: join(mkdtempSync(join(tmpdir(), 'lh-sync-retention-activity2-')), 'r.db'),
    })
    const { syncActivitySeries } = await import('../src/repos/sync-retention')
    appendSyncEvents(
      [
        {
          id: 'ancient',
          kind: 'remote_change',
          subjectTable: 'n',
          subjectId: 'a',
          hlc: 1,
          at: NOW - 40 * DAY,
        },
      ],
      { db: local },
    )
    const series = syncActivitySeries({ db: local, days: 2, now: NOW })
    expect(series).toHaveLength(2)
    expect(series.every((day) => day.events === 0)).toBe(true)
    expect(syncActivitySeries({ db: local, days: 500, now: NOW }).length).toBeLessThanOrEqual(90)
  })
})
