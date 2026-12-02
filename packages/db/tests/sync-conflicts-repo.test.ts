/**
 * Conflict records (migration 426, spec 26 LSYN-033).
 *
 * A merge's conflicts are written once, settled once, and readable afterwards. The losing value
 * stays in the row so a decision can be explained; the summary counts what still needs a person.
 */
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { beforeAll, describe, expect, it } from 'vitest'
import { MIGRATIONS, assertMigrationOrder } from '../src/migrations'
import { syncConflictsMigration } from '../src/migrations/426-sync-conflicts'
import { initDb, type LearningHubDB } from '../src/index'
import {
  conflictId,
  hasUnresolvedConflict,
  listSyncConflicts,
  recordSyncConflicts,
  resolveSyncConflict,
  syncConflictSummary,
} from '../src/repos/sync-conflicts'

const AT = 1_800_000_000_000
let db: LearningHubDB

beforeAll(async () => {
  db = await initDb({ path: join(mkdtempSync(join(tmpdir(), 'lh-conflicts-')), 'c.db') })
})

function row(overrides: Partial<Parameters<typeof recordSyncConflicts>[0][number]> = {}) {
  return {
    sessionId: 'session-1',
    peerId: 'peer-a',
    subjectTable: 'notes',
    subjectId: 'note-1',
    field: 'title',
    winner: 'incoming' as const,
    localValue: 'mine',
    remoteValue: 'theirs',
    createdAt: AT,
    ...overrides,
  }
}

describe('migration 426', () => {
  it('is registered once and in order', () => {
    expect(() => assertMigrationOrder(MIGRATIONS)).not.toThrow()
    expect(syncConflictsMigration.id).toBe(426)
    expect(MIGRATIONS.filter((m) => m.id === 426)).toHaveLength(1)
  })
})

describe('recordSyncConflicts', () => {
  it('records a conflict with both values and the winning side', () => {
    expect(recordSyncConflicts([row()], { db })).toBe(1)
    const [stored] = listSyncConflicts({ db })
    expect(stored).toMatchObject({
      id: conflictId({
        sessionId: 'session-1',
        subjectTable: 'notes',
        subjectId: 'note-1',
        field: 'title',
      }),
      winner: 'incoming',
      localValue: 'mine',
      remoteValue: 'theirs',
      resolvedAt: null,
      resolution: null,
    })
  })

  it('treats the same session and field as one row', () => {
    expect(recordSyncConflicts([row({ winner: 'local' })], { db })).toBe(0)
    expect(listSyncConflicts({ db })).toHaveLength(1)
  })

  it('keeps separate rows for separate fields and peers', () => {
    recordSyncConflicts([row({ field: 'body', peerId: 'peer-b' })], { db })
    expect(listSyncConflicts({ db })).toHaveLength(2)
  })
})

describe('resolveSyncConflict', () => {
  it('settles once and keeps the first answer', () => {
    // Settle the peer-a title row by its stable id, so the unresolved one left is peer-b's.
    const id = conflictId({
      sessionId: 'session-1',
      subjectTable: 'notes',
      subjectId: 'note-1',
      field: 'title',
    })
    const first = resolveSyncConflict(id, 'keep_local', { db, at: AT + 10 })
    expect(first).toMatchObject({ resolution: 'keep_local', resolvedAt: AT + 10 })

    const second = resolveSyncConflict(id, 'keep_remote', { db, at: AT + 20 })
    expect(second).toMatchObject({ resolution: 'keep_local', resolvedAt: AT + 10 })
  })

  it('returns null for an unknown id', () => {
    expect(resolveSyncConflict('nope', 'keep_local', { db })).toBeNull()
  })
})

describe('listing and summary', () => {
  it('lists unresolved by default and everything when asked', () => {
    expect(listSyncConflicts({ db })).toHaveLength(1)
    expect(listSyncConflicts({ db, unresolvedOnly: false })).toHaveLength(2)
  })

  it('counts what is left per peer', () => {
    const summary = syncConflictSummary({ db })
    expect(summary).toMatchObject({ unresolved: 1, resolved: 1 })
    expect(summary.byPeer).toEqual([{ peerId: 'peer-b', unresolved: 1 }])
  })

  it('marks a record that still has an unresolved conflict', () => {
    expect(hasUnresolvedConflict('notes', 'note-1', { db })).toBe(true)
    expect(hasUnresolvedConflict('notes', 'other', { db })).toBe(false)
  })
})
