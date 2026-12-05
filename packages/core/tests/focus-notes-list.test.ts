/** Reading past notes (AMB-2602). */
import { describe, expect, it } from 'vitest'
import {
  DELETE_UNDO_SECONDS,
  afterSessionDiscarded,
  deleteNote,
  edit,
  listNotes,
  mergesAcrossSessions,
  search,
  separateShare,
  type NoteRow,
} from '../src/focus/notes/notes-list'

const row = (over: Partial<NoteRow> = {}): NoteRow => ({
  id: 'n1',
  sessionId: 's1',
  sessionDate: '2026-12-01',
  sessionMinutes: 25,
  offsetSeconds: 60,
  text: 'chapter three was hard',
  editedAt: null,
  unattached: false,
  ...over,
})

describe('AMB-2602 notes list', () => {
  it('lists newest first with offsets kept', () => {
    const rows = [
      row({ id: 'a', sessionDate: '2026-11-30' }),
      row({ id: 'b', sessionDate: '2026-12-01' }),
    ]
    expect(listNotes(rows).map((r) => r.id)).toEqual(['b', 'a'])
    expect(listNotes(rows)[0].offsetSeconds).toBe(60)
  })

  it('searches notes and reflections with the match position', () => {
    const hits = search(
      [
        { id: 'n1', text: 'chapter three was hard', reflection: false },
        { id: 'r1', text: 'good focus in chapter four', reflection: true },
      ],
      'chapter',
    )
    expect(hits).toHaveLength(2)
    expect(hits[0].matchStart).toBe(0)
    expect(search([{ id: 'n1', text: 'x', reflection: false }], '  ')).toEqual([])
  })

  it('marks an edit with its time', () => {
    expect(edit(row(), 'rewritten', '2026-12-02T10:00:00Z').editedAt).toBe('2026-12-02T10:00:00Z')
  })

  it('deletes with no confirmation and a ten second undo', () => {
    expect(deleteNote(DELETE_UNDO_SECONDS)).toEqual({ needsConfirm: false, undoAvailable: true })
    expect(deleteNote(DELETE_UNDO_SECONDS + 1).undoAvailable).toBe(false)
  })

  it('keeps a discarded session note as unattached', () => {
    expect(afterSessionDiscarded(row())).toMatchObject({ sessionId: null, unattached: true })
  })

  it('never merges across sessions and has no separate share', () => {
    expect(mergesAcrossSessions()).toBe(false)
    expect(separateShare()).toBe(false)
  })
})
