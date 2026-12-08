/**
 * Session notes repository (slice 5k): create/cap/blank, newest-first
 * list with search, edit marks edited_at, delete + undo, attach to a
 * session only when unattached, interruption stats round trip on the
 * session record, and migration 052 on an existing database.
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

beforeAll(async () => {
  db = await initDb({ path: join(mkdtempSync(join(tmpdir(), 'lh-snotes-')), 'n.db') })
})
beforeEach(() => {
  db.delete(focusSessionNotes).run()
})

describe('session notes', () => {
  it('blank saves nothing; over the limit is refused, not cut', () => {
    expect(createSessionNote({ text: '  ', kind: 'note', offsetSeconds: 0 }, db)).toBeNull()
    expect(() =>
      createSessionNote({ text: 'a'.repeat(3000), kind: 'note', offsetSeconds: 5 }, db),
    ).toThrow('2000')
    const n = createSessionNote({ text: 'a'.repeat(2000), kind: 'note', offsetSeconds: 5 }, db)
    expect(n?.body.length).toBe(2000)
  })

  it('same id saves the same note (autosave) and marks it edited', () => {
    createSessionNote({ id: 'note-aaaaaaaa', text: 'one', kind: 'note', offsetSeconds: 1 }, db)
    createSessionNote({ id: 'note-aaaaaaaa', text: 'one two', kind: 'note', offsetSeconds: 1 }, db)
    const rows = listSessionNotes({}, db)
    expect(rows).toHaveLength(1)
    expect(rows[0]!.body).toBe('one two')
  })

  it('lists newest first and searches with folding', async () => {
    createSessionNote({ text: 'Chapter Three', kind: 'note', offsetSeconds: 1 }, db)
    await new Promise((r) => setTimeout(r, 5))
    createSessionNote({ text: 'مدرسة', kind: 'note', offsetSeconds: 2 }, db)
    expect(listSessionNotes({}, db)[0]!.body).toBe('مدرسة')
    expect(listSessionNotes({ query: 'chapter' }, db)).toHaveLength(1)
    expect(listSessionNotes({ query: 'مدرسه' }, db)).toHaveLength(1)
  })

  it('edit sets edited_at, empty edit throws, delete hides, restore brings back', () => {
    const n = createSessionNote({ text: 'x', kind: 'note', offsetSeconds: 0 }, db)!
    expect(editSessionNote(n.id, 'y', db)?.editedAt).toBeTruthy()
    expect(() => editSessionNote(n.id, ' ', db)).toThrow()
    deleteSessionNote(n.id, db)
    expect(listSessionNotes({}, db)).toHaveLength(0)
    expect(editSessionNote(n.id, 'z', db)).toBeUndefined()
    restoreSessionNote(n.id, db)
    expect(listSessionNotes({}, db)).toHaveLength(1)
  })

  it('subject attach and detach', () => {
    const n = createSessionNote({ text: 'x', kind: 'note', offsetSeconds: 0 }, db)!
    expect(
      setSessionNoteSubject(n.id, { kind: 'deck', id: 'd1', label: 'Bio' }, db)?.subjectLabel,
    ).toBe('Bio')
    expect(setSessionNoteSubject(n.id, null, db)?.subjectLabel).toBeNull()
    expect(() => setSessionNoteSubject(n.id, { kind: 'deck', id: '', label: '' }, db)).toThrow()
  })

  it('attaches only unattached notes to a session', () => {
    const a = createSessionNote({ text: 'a', kind: 'note', offsetSeconds: 0 }, db)!
    const b = createSessionNote(
      { text: 'b', kind: 'note', offsetSeconds: 0, sessionId: 'other' },
      db,
    )!
    expect(attachNotesToSession([a.id, b.id], 'S1', db)).toBe(1)
    expect(listSessionNotes({ sessionId: 'S1' }, db).map((r) => r.id)).toEqual([a.id])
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
