/**
 * History search (spec 26 LSYN-030): substring, scoped, bounded, and paged by cursor.
 */
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { beforeAll, describe, expect, it } from 'vitest'
import { initDb, type LearningHubDB } from '../src/index'
import { appendSyncEvents } from '../src/repos/sync-events'
import { recordSyncSession } from '../src/repos/sync-sessions'
import {
  formatHistoryCursor,
  parseHistoryCursor,
  searchSyncHistory,
  HISTORY_SEARCH_LIMIT,
} from '../src/repos/sync-history-search'

const NOW = 1_800_000_000_000
let db: LearningHubDB

beforeAll(async () => {
  db = await initDb({ path: join(mkdtempSync(join(tmpdir(), 'lh-history-search-')), 's.db') })
  appendSyncEvents(
    [
      {
        id: 'e1',
        kind: 'remote_change',
        subjectTable: 'notes',
        subjectId: 'lease-note',
        hlc: 1,
        at: NOW - 300,
      },
      {
        id: 'e2',
        kind: 'remote_change',
        subjectTable: 'cards',
        subjectId: 'card-1',
        hlc: 2,
        at: NOW - 200,
      },
      {
        id: 'e3',
        kind: 'remote_change',
        subjectTable: 'notes',
        subjectId: 'other',
        hlc: 3,
        at: NOW - 100,
      },
    ],
    { db },
  )
  recordSyncSession(
    {
      id: 'session-a',
      peerId: 'kitchen-laptop',
      transport: 'lan',
      role: 'host',
      state: 'failed',
      startedAt: NOW - 500,
      endedAt: NOW - 400,
      lastErrorCode: 'lan-timeout',
    },
    { db },
  )
  recordSyncSession(
    {
      id: 'session-b',
      peerId: 'phone',
      transport: 'lan',
      role: 'guest',
      state: 'done',
      startedAt: NOW - 250,
      endedAt: NOW - 150,
    },
    { db },
  )
})

describe('searchSyncHistory', () => {
  it('matches a row id across the stream', () => {
    const result = searchSyncHistory({ db, query: 'lease' })
    expect(result.matches).toHaveLength(1)
    expect(result.matches[0]).toMatchObject({ kind: 'event', subjectId: 'lease-note' })
  })

  it('matches case-insensitively and over a table name', () => {
    const result = searchSyncHistory({ db, query: 'NOTES' })
    expect(result.matches).toHaveLength(2)
  })

  it('scopes to sessions and finds a peer or an error code', () => {
    const peer = searchSyncHistory({ db, query: 'kitchen', scope: 'sessions' })
    expect(peer.matches).toHaveLength(1)
    expect(peer.matches[0]).toMatchObject({ kind: 'session', id: 'session-a' })

    const error = searchSyncHistory({ db, query: 'lan-timeout', scope: 'sessions' })
    expect(error.matches[0]).toMatchObject({ lastErrorCode: 'lan-timeout' })
  })

  it('returns newest first across both kinds', () => {
    const result = searchSyncHistory({ db, query: 'e', scope: 'all', limit: 100 })
    const stamps = result.matches.map((match) =>
      match.kind === 'event' ? match.at : match.endedAt,
    )
    expect([...stamps].sort((a, b) => b - a)).toEqual(stamps)
  })

  it('pages with a cursor and stops when there is nothing left', () => {
    const first = searchSyncHistory({ db, query: 'note', limit: 1 })
    expect(first.matches).toHaveLength(1)
    expect(first.nextCursor).toBe(formatHistoryCursor(1))

    const second = searchSyncHistory({ db, query: 'note', limit: 1, cursor: first.nextCursor })
    expect(second.matches).toHaveLength(1)
    expect(second.nextCursor).toBeNull()
  })

  it('refuses an empty query and caps the page size', () => {
    expect(() => searchSyncHistory({ db, query: '   ' })).toThrow()
    expect(HISTORY_SEARCH_LIMIT).toBe(100)
    expect(
      searchSyncHistory({ db, query: 'notes', limit: 10_000 }).matches.length,
    ).toBeLessThanOrEqual(HISTORY_SEARCH_LIMIT)
  })

  it('rejects a cursor it did not write', () => {
    expect(() => parseHistoryCursor('nope')).toThrow()
    expect(() => searchSyncHistory({ db, query: 'notes', cursor: 'nope' })).toThrow()
  })
})
