/**
 * Local sync session records (migration 423, spec 26 LSYN-002 rule 2).
 *
 * The state machine writes one record per terminal session; this checks the storage keeps exactly
 * one, reads newest first, answers "what did the last exchange with this device do", and forgets old
 * rows on a retention sweep.
 */
import { beforeAll, describe, expect, it } from 'vitest'
import { initDb, type LearningHubDB } from '../src/index'
import {
  latestSyncSessionFor,
  listSyncSessions,
  pruneSyncSessions,
  recordSyncSession,
} from '../src/repos/sync-sessions'

let database: LearningHubDB

beforeAll(async () => {
  database = await initDb({ path: ':memory:' })
})

const base = {
  transport: 'lan',
  role: 'guest' as const,
  startedAt: 1_000,
  endedAt: 2_000,
  bytesIn: 4096,
  bytesOut: 2048,
}

describe('sync session records', () => {
  it('keeps one row per session, even when the recorder reports it twice', () => {
    const first = recordSyncSession(
      { ...base, id: 'sess-1', peerId: 'peer-a', state: 'done', inserted: 3, updated: 1 },
      { db: database },
    )
    expect(first.inserted).toBe(3)
    const again = recordSyncSession(
      { ...base, id: 'sess-1', peerId: 'peer-a', state: 'failed', inserted: 99 },
      { db: database },
    )
    expect(again.state).toBe('done')
    expect(again.inserted).toBe(3)
    expect(listSyncSessions({ db: database, peerId: 'peer-a' })).toHaveLength(1)
  })

  it('reads newest first and answers what the last exchange with a device did', () => {
    recordSyncSession(
      {
        ...base,
        id: 'sess-2',
        peerId: 'peer-a',
        state: 'failed',
        endedAt: 5_000,
        lastErrorCode: 'network',
        lastErrorMessage: 'host did not answer',
      },
      { db: database },
    )
    const rows = listSyncSessions({ db: database, peerId: 'peer-a' })
    expect(rows.map((row) => row.id)).toEqual(['sess-2', 'sess-1'])
    const latest = latestSyncSessionFor('peer-a', { db: database })
    expect(latest?.state).toBe('failed')
    expect(latest?.lastErrorCode).toBe('network')
  })

  it('drops records past the retention window and keeps the rest', () => {
    const removed = pruneSyncSessions({ db: database, before: 3_000 })
    expect(removed).toBe(1)
    expect(listSyncSessions({ db: database, peerId: 'peer-a' }).map((row) => row.id)).toEqual([
      'sess-2',
    ])
  })
})
