/**
 * The local sync history-event stream (migration 424, spec 26 LSYN-030).
 *
 * The properties that matter: an event names a row rather than copying it, a listener resumes from
 * a cursor and gets exactly what comes after it, a page is bounded, and a cursor that does not fit
 * the stream is an error instead of a quiet empty page.
 */
import { beforeAll, describe, expect, it } from 'vitest'
import { initDb, type LearningHubDB } from '../src/index'
import {
  appendSyncEvent,
  appendSyncEvents,
  formatSyncEventCursor,
  parseSyncEventCursor,
  readSyncEvents,
  SYNC_EVENT_PAGE_LIMIT,
} from '../src/repos/sync-events'

let database: LearningHubDB

beforeAll(async () => {
  database = await initDb({ path: ':memory:' })
})

function event(n: number) {
  return {
    id: `evt-${n}`,
    kind: 'remote_change',
    subjectTable: 'notes',
    subjectId: `note-${n}`,
    changed: ['title'],
    peerId: 'peer-a',
    hlc: 1_000 + n,
    at: 2_000 + n,
  }
}

describe('sync event stream', () => {
  it('carries a reference to the row, not a copy of it', () => {
    const row = appendSyncEvent(event(1), { db: database })
    expect(row.subjectTable).toBe('notes')
    expect(row.subjectId).toBe('note-1')
    expect(JSON.parse(row.changed)).toEqual(['title'])
    // Nothing here holds a value from the record itself.
    expect(Object.keys(row)).not.toContain('value')
  })

  it('is idempotent on the event id', () => {
    const again = appendSyncEvent(event(1), { db: database })
    expect(again.seq).toBe(1)
    expect(readSyncEvents({ db: database }).events).toHaveLength(1)
  })

  it('resumes from a cursor with exactly the events after it and nothing before', () => {
    appendSyncEvents([event(2), event(3), event(4)], { db: database })
    const first = readSyncEvents({ db: database, limit: 2 })
    expect(first.events.map((row) => row.id)).toEqual(['evt-1', 'evt-2'])
    expect(first.hasMore).toBe(true)
    const second = readSyncEvents({ db: database, cursor: first.nextCursor, limit: 2 })
    expect(second.events.map((row) => row.id)).toEqual(['evt-3', 'evt-4'])
    expect(second.hasMore).toBe(false)
    // Nothing before the cursor comes back, and nothing is repeated.
    expect(second.events.every((row) => row.seq > parseSyncEventCursor(first.nextCursor))).toBe(
      true,
    )
  })

  it('bounds a page whatever the caller asks for', () => {
    const many = Array.from({ length: SYNC_EVENT_PAGE_LIMIT + 25 }, (_, index) =>
      event(100 + index),
    )
    appendSyncEvents(many, { db: database })
    const page = readSyncEvents({ db: database, limit: 10_000 })
    expect(page.events).toHaveLength(SYNC_EVENT_PAGE_LIMIT)
    expect(page.hasMore).toBe(true)
  })

  it('fails visibly on a cursor it cannot place', () => {
    expect(() => readSyncEvents({ db: database, cursor: 'not-a-cursor' })).toThrow(/malformed/)
    const past = formatSyncEventCursor(99_999)
    expect(() => readSyncEvents({ db: database, cursor: past })).toThrow(/past the newest/)
  })
})
