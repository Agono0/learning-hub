/**
 * Clearing the sync history leaves the synced content alone (spec 26 LSYN-030, folder 41 storage
 * pressure rule 3).
 *
 * This is the test that makes "forget the history on demand" safe to ship. The history is a log of
 * what this device exchanged; the content is the person's data. A clear that took a note with it
 * would be the worst kind of bug - it looks like a storage setting and it is a data loss - so the
 * assertion is not "nothing threw" but "the note is still there, with its body, through the same
 * repo that reads it normally".
 *
 * The second half pins the documented exception: listener cursors are deliberately left in place,
 * so a listener finds its cursor ahead of an empty stream and reports the gap instead of quietly
 * resuming at nothing.
 */
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { beforeAll, describe, expect, it } from 'vitest'
import { initDb, type LearningHubDB } from '../src/index'
import { createNote, getNoteDetail } from '../src/repos/notes'
import { appendSyncEvents, readSyncEvents } from '../src/repos/sync-events'
import { listSyncSessions, recordSyncSession } from '../src/repos/sync-sessions'
import { clearSyncHistory, syncStorageReport } from '../src/repos/sync-retention'
import { readSyncCursor, writeSyncCursor } from '../src/repos/sync-cursors'

const NOW = 1_800_000_000_000

let db: LearningHubDB

beforeAll(async () => {
  db = await initDb({ path: join(mkdtempSync(join(tmpdir(), 'lh-sync-clear-')), 'c.db') })
})

describe('clearing the sync history', () => {
  it('forgets the history and leaves the synced content there and readable', () => {
    const created = createNote(
      { workspaceId: null },
      { title: 'Quarterly plan', content: 'the plan body, which is the person data' },
      { db },
    )
    const noteId = created.note.id

    // The history a real exchange would have left: two events naming that note, one session record.
    appendSyncEvents(
      [
        {
          id: 'evt-clear-1',
          kind: 'remote_change',
          subjectTable: 'notes',
          subjectId: String(noteId),
          changed: ['title'],
          peerId: 'peer-a',
          hlc: NOW - 2000,
          at: NOW - 2000,
        },
        {
          id: 'evt-clear-2',
          kind: 'remote_change',
          subjectTable: 'notes',
          subjectId: String(noteId),
          changed: ['content'],
          peerId: 'peer-a',
          hlc: NOW - 1000,
          at: NOW - 1000,
        },
      ],
      { db },
    )
    recordSyncSession(
      {
        id: 'session-clear-1',
        peerId: 'peer-a',
        transport: 'lan',
        role: 'host',
        state: 'done',
        startedAt: NOW - 5000,
        endedAt: NOW,
        inserted: 2,
      },
      { db },
    )

    const before = syncStorageReport({ db })
    expect(before.events.count).toBeGreaterThanOrEqual(2)
    expect(before.sessions.count).toBeGreaterThanOrEqual(1)

    const result = clearSyncHistory({ db })

    // The history is gone, and the clear says how much it removed rather than leaving it to guess.
    expect(result.deletedEvents).toBe(before.events.count)
    expect(result.deletedSessions).toBe(before.sessions.count)
    expect(syncStorageReport({ db }).events.count).toBe(0)
    expect(syncStorageReport({ db }).sessions.count).toBe(0)
    expect(readSyncEvents({ db, limit: 50 }).events).toHaveLength(0)
    expect(listSyncSessions({ db, limit: 50 })).toHaveLength(0)

    // The content is untouched, and still readable through the repo that normally reads it.
    const detail = getNoteDetail(noteId, { db })
    expect(detail).not.toBeNull()
    expect(detail!.note.title).toBe('Quarterly plan')
    expect(detail!.note.content).toBe('the plan body, which is the person data')
  })

  it('leaves listener cursors in place, so the gap is reported rather than hidden', () => {
    writeSyncCursor('held-events', 'seq:2', NOW, { db })
    appendSyncEvents(
      [
        {
          id: 'evt-clear-3',
          kind: 'remote_change',
          subjectTable: 'notes',
          subjectId: '1',
          changed: [],
          peerId: 'peer-a',
          hlc: NOW,
          at: NOW,
        },
      ],
      { db },
    )

    clearSyncHistory({ db })

    expect(readSyncEvents({ db, limit: 10 }).events).toHaveLength(0)
    expect(readSyncCursor('held-events', { db })).toBe('seq:2')
    expect(syncStorageReport({ db }).listeners).toBe(1)
  })
})
