/**
 * Session notes repository (slice 5k): create/cap/blank, newest-first
 * list with search, edit marks edited_at, delete + undo, attach to a
 * session only when unattached, interruption stats round trip on the
 * session record, and migration 052 on an existing database.
 *
 * Plus the workspace dimension (#5493): every function takes the scope, a note in one workspace is
 * invisible and immutable to another, and an id that already exists outside the caller's scope is
 * refused rather than overwritten.
 */
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { beforeAll, beforeEach, describe, expect, it } from 'vitest'
import {
  attachNotesToSession,
  createSessionNote,
  deleteSessionNote,
  deleteSessionRecordsInRange,
  listSessionRecordsInRange,
  editSessionNote,
  focusSessionNotes,
  getSessionRecord,
  initDb,
  insertSessionRecord,
  listSessionNotes,
  restoreSessionNote,
  setSessionNoteSubject,
  type LearningHubDB,
} from '../src/index'

let db: LearningHubDB

/** The note a create made, failing loudly when it made none. */
function made(
  input: Parameters<typeof createSessionNote>[0],
  workspaceId: string | null = null,
) {
  const result = createSessionNote(input, workspaceId, db)
  if (result.kind !== 'created') throw new Error(`create returned ${result.kind}`)
  return result.note
}

beforeAll(async () => {
  db = await initDb({ path: join(mkdtempSync(join(tmpdir(), 'lh-snotes-')), 'n.db') })
})
beforeEach(() => {
  db.delete(focusSessionNotes).run()
})

describe('session notes', () => {
  it('blank saves nothing; over the limit is refused, not cut', () => {
    expect(createSessionNote({ text: '  ', kind: 'note', offsetSeconds: 0 }, null, db).kind).toBe(
      'blank',
    )
    expect(() =>
      createSessionNote({ text: 'a'.repeat(3000), kind: 'note', offsetSeconds: 5 }, null, db),
    ).toThrow('2000')
    expect(
      made({ text: 'a'.repeat(2000), kind: 'note', offsetSeconds: 5 }).body.length,
    ).toBe(2000)
  })

  it('same id saves the same note (autosave) and marks it edited', () => {
    made({ id: 'note-aaaaaaaa', text: 'one', kind: 'note', offsetSeconds: 1 })
    made({ id: 'note-aaaaaaaa', text: 'one two', kind: 'note', offsetSeconds: 1 })
    const rows = listSessionNotes({}, null, db)
    expect(rows).toHaveLength(1)
    expect(rows[0]!.body).toBe('one two')
  })

  it('lists newest first and searches with folding', async () => {
    made({ text: 'Chapter Three', kind: 'note', offsetSeconds: 1 })
    await new Promise((r) => setTimeout(r, 5))
    made({ text: 'مدرسة', kind: 'note', offsetSeconds: 2 })
    expect(listSessionNotes({}, null, db)[0]!.body).toBe('مدرسة')
    expect(listSessionNotes({ query: 'chapter' }, null, db)).toHaveLength(1)
    expect(listSessionNotes({ query: 'مدرسه' }, null, db)).toHaveLength(1)
  })

  it('edit sets edited_at, empty edit throws, delete hides, restore brings back', () => {
    const n = made({ text: 'x', kind: 'note', offsetSeconds: 0 })
    expect(editSessionNote(n.id, 'y', null, db)?.editedAt).toBeTruthy()
    expect(() => editSessionNote(n.id, ' ', null, db)).toThrow()
    deleteSessionNote(n.id, null, db)
    expect(listSessionNotes({}, null, db)).toHaveLength(0)
    expect(editSessionNote(n.id, 'z', null, db)).toBeUndefined()
    restoreSessionNote(n.id, null, db)
    expect(listSessionNotes({}, null, db)).toHaveLength(1)
  })

  it('subject attach and detach', () => {
    const n = made({ text: 'x', kind: 'note', offsetSeconds: 0 })
    expect(
      setSessionNoteSubject(n.id, { kind: 'deck', id: 'd1', label: 'Bio' }, null, db)?.subjectLabel,
    ).toBe('Bio')
    expect(setSessionNoteSubject(n.id, null, null, db)?.subjectLabel).toBeNull()
    expect(() =>
      setSessionNoteSubject(n.id, { kind: 'deck', id: '', label: '' }, null, db),
    ).toThrow()
  })

  it('attaches only unattached notes to a session', () => {
    const a = made({ text: 'a', kind: 'note', offsetSeconds: 0 })
    const b = made({ text: 'b', kind: 'note', offsetSeconds: 0, sessionId: 'other' })
    expect(attachNotesToSession([a.id, b.id], 'S1', null, db)).toBe(1)
    expect(listSessionNotes({ sessionId: 'S1' }, null, db).map((r) => r.id)).toEqual([a.id])
  })
})

describe('the workspace dimension (#5493)', () => {
  it('a note is stamped with the scope it was written in', () => {
    const mine = made({ text: 'mine', kind: 'note', offsetSeconds: 0 }, 'ws-a')
    expect(mine.workspaceId).toBe('ws-a')
    expect(made({ text: 'install', kind: 'note', offsetSeconds: 0 }).workspaceId).toBeNull()
  })

  it('a list, an edit and a delete in one scope cannot see or touch another scope', () => {
    const a = made({ text: 'A note', kind: 'note', offsetSeconds: 0 }, 'ws-a')
    const b = made({ text: 'B note', kind: 'note', offsetSeconds: 0 }, 'ws-b')
    expect(listSessionNotes({}, 'ws-a', db).map((r) => r.id)).toEqual([a.id])
    expect(listSessionNotes({}, null, db)).toHaveLength(0)
    expect(editSessionNote(b.id, 'rewritten', 'ws-a', db)).toBeUndefined()
    expect(listSessionNotes({}, 'ws-b', db)[0]!.body).toBe('B note')
    expect(deleteSessionNote(b.id, 'ws-a', db)).toBe(0)
    expect(listSessionNotes({}, 'ws-b', db)).toHaveLength(1)
    expect(restoreSessionNote(b.id, 'ws-a', db)).toBeUndefined()
    expect(setSessionNoteSubject(b.id, null, 'ws-a', db)).toBeUndefined()
  })

  it('an id that exists outside the scope is refused, not overwritten', () => {
    made({ id: 'note-bbbbbbbb', text: 'theirs', kind: 'note', offsetSeconds: 0 }, 'ws-b')
    const refused = createSessionNote(
      { id: 'note-bbbbbbbb', text: 'mine now', kind: 'note', offsetSeconds: 0 },
      'ws-a',
      db,
    )
    expect(refused.kind).toBe('id-taken')
    expect(listSessionNotes({}, 'ws-b', db)[0]!.body).toBe('theirs')
    expect(listSessionNotes({}, 'ws-a', db)).toHaveLength(0)
  })

  it('attaches only notes in the caller scope', () => {
    const mine = made({ text: 'a', kind: 'note', offsetSeconds: 0 }, 'ws-a')
    const theirs = made({ text: 'b', kind: 'note', offsetSeconds: 0 }, 'ws-b')
    expect(attachNotesToSession([mine.id, theirs.id], 'S1', 'ws-a', db)).toBe(1)
    expect(listSessionNotes({ sessionId: 'S1' }, 'ws-a', db).map((r) => r.id)).toEqual([mine.id])
    expect(listSessionNotes({ sessionId: 'S1' }, 'ws-b', db)).toHaveLength(0)
  })
})

describe('interruption stats on records', () => {
  it('round trips count, times and flags', () => {
    const rec = insertSessionRecord(
      {
        segments: [{ startedAt: '2026-11-29T08:00:00.000Z', endedAt: '2026-11-29T08:30:00.000Z' }],
        plannedMinutes: 30,
        breaks: 0,
        localDate: '2026-11-29',
        workspaceId: null,
        interruptions: { count: 3, totalAwaySeconds: 200, longestAwaySeconds: 120 },
        restored: true,
      },
      db,
    )!
    const row = getSessionRecord(rec.id, null, db)!
    expect(row.interruptionCount).toBe(3)
    expect(row.totalAwaySeconds).toBe(200)
    expect(row.longestAwaySeconds).toBe(120)
    expect(row.restored).toBe(true)
    expect(row.interruptionsUntracked).toBe(false)
  })
})

describe('history facts and range delete (slice 5l)', () => {
  const seg = (day: string, minutes: number) => ({
    segments: [
      {
        startedAt: `${day}T08:00:00.000Z`,
        endedAt: new Date(Date.parse(`${day}T08:00:00.000Z`) + minutes * 60_000).toISOString(),
      },
    ],
    plannedMinutes: 25,
    breaks: 0,
    localDate: day,
    workspaceId: null,
  })

  it('stores scene name and the ended-early flag', () => {
    const rec = insertSessionRecord({ ...seg('2026-09-01', 10), sceneName: 'Rain' }, db)!
    const row = getSessionRecord(rec.id, null, db)!
    expect(row.sceneName).toBe('Rain')
    expect(row.endedEarly).toBe(true)
  })

  it('range delete needs the matching count, tombstones only the range and leaves other rows', () => {
    insertSessionRecord(seg('2026-09-10', 20), db)
    insertSessionRecord(seg('2026-09-11', 20), db)
    const keep = insertSessionRecord(seg('2026-09-20', 20), db)!
    expect(listSessionRecordsInRange('2026-09-10', '2026-09-12', null, db)).toHaveLength(2)
    expect(() => deleteSessionRecordsInRange('2026-09-10', '2026-09-12', 5, null, db)).toThrow(/changed/)
    expect(deleteSessionRecordsInRange('2026-09-10', '2026-09-12', 2, null, db)).toBe(2)
    expect(listSessionRecordsInRange('2026-09-10', '2026-09-12', null, db)).toHaveLength(0)
    expect(getSessionRecord(keep.id, null, db)).toBeDefined()
  })

  it('a range over the cap is refused', () => {
    for (let i = 0; i < 501; i++) insertSessionRecord(seg('2026-08-15', 20), db)
    expect(() => deleteSessionRecordsInRange('2026-08-15', '2026-08-15', 501, null, db)).toThrow(
      /at most/,
    )
  })
})

describe('away seconds on the session record (migration 617, AMB-2504 rule 4)', () => {
  it('round trips, and a record without it reads without the field', async () => {
    const { sessionAwaySecondsMigration } =
      await import('../src/migrations/617-session-away-seconds')
    expect(sessionAwaySecondsMigration.id).toBe(617)
    const base = {
      segments: [{ startedAt: '2026-12-04T10:00:00.000Z', endedAt: '2026-12-04T10:10:00.000Z' }],
      plannedMinutes: 25,
      breaks: 1,
      localDate: '2026-12-04',
      workspaceId: null,
    }
    insertSessionRecord({ id: 'away-1', ...base, breakSeconds: 900 }, db)
    insertSessionRecord({ id: 'away-2', ...base, breakSeconds: 100 }, db)
    expect(getSessionRecord('away-1', null, db)?.awaySeconds).toBe(300)
    expect(getSessionRecord('away-2', null, db)?.awaySeconds).toBeNull()
  })
})
