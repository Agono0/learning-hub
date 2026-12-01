import { describe, expect, it } from 'vitest'
import {
  AUDITED_FIELDS,
  appendEditLog,
  auditTrailIsComplete,
  buildEditEntry,
  diffSessionFields,
  editNotice,
  editsForSession,
  isExcludedFromLeague,
  summarizeEdits,
  type SessionEditEntry,
} from '../src/focus/audit/edit-audit'

const entry = (
  id: string,
  sessionId: string,
  editedAt: string,
  before: Record<string, unknown>,
  after: Record<string, unknown>,
  actor: 'user' | 'import' | 'repair' = 'user',
  correction = false,
): SessionEditEntry =>
  buildEditEntry({
    id,
    sessionId,
    editedAt,
    actor,
    correction,
    before: before as never,
    after: after as never,
  })!

describe('session edit audit (STS-003.3)', () => {
  it('records only the fields that changed, in a fixed order', () => {
    const changes = diffSessionFields(
      { focusedSeconds: 1500, endedAt: '2026-12-01T10:00:00.000Z', rating: 3 },
      { focusedSeconds: 1800, endedAt: '2026-12-01T10:00:00.000Z', rating: 4 },
    )
    expect(changes).toEqual([
      { field: 'focusedSeconds', before: 1500, after: 1800 },
      { field: 'rating', before: 3, after: 4 },
    ])
  })

  it('reports a value that was absent as null rather than undefined', () => {
    const changes = diffSessionFields({}, { rating: 5 })
    expect(changes).toEqual([{ field: 'rating', before: null, after: 5 }])
  })

  it('reports an unlinked note as null', () => {
    const changes = diffSessionFields({ noteId: 'note-1' }, { noteId: null })
    expect(changes).toEqual([{ field: 'noteId', before: 'note-1', after: null }])
  })

  it('keeps the audit field list stable and in report order', () => {
    expect(AUDITED_FIELDS).toEqual(['focusedSeconds', 'endedAt', 'rating', 'noteId'])
  })

  it('an edit that changes nothing produces no entry', () => {
    const built = buildEditEntry({
      id: 'e1',
      sessionId: 's1',
      editedAt: '2026-12-01T10:05:00.000Z',
      actor: 'user',
      correction: false,
      before: { focusedSeconds: 1500, rating: 3 },
      after: { focusedSeconds: 1500, rating: 3 },
    })
    expect(built).toBeNull()
  })

  it('refuses an entry with no id, no session or an unparseable time', () => {
    const base = {
      id: 'e1',
      sessionId: 's1',
      editedAt: '2026-12-01T10:05:00.000Z',
      actor: 'user' as const,
      correction: false,
      before: { rating: 3 },
      after: { rating: 4 },
    }
    expect(() => buildEditEntry({ ...base, id: '' })).toThrow('edit id is required')
    expect(() => buildEditEntry({ ...base, sessionId: '' })).toThrow('sessionId is required')
    expect(() => buildEditEntry({ ...base, editedAt: 'yesterday' })).toThrow(
      'editedAt must be a timestamp',
    )
  })

  it('appends without touching the earlier log', () => {
    const first = entry('e1', 's1', '2026-12-01T10:05:00.000Z', { rating: 3 }, { rating: 4 })
    const log = appendEditLog([], first)
    const next = appendEditLog(
      log,
      entry('e2', 's1', '2026-12-01T11:00:00.000Z', { rating: 4 }, { rating: 5 }),
    )
    expect(log).toHaveLength(1)
    expect(next).toHaveLength(2)
    expect(next[0]).toEqual(first)
  })

  it('refuses a duplicate id, so an earlier entry cannot be replaced', () => {
    const log = appendEditLog(
      [],
      entry('e1', 's1', '2026-12-01T10:05:00.000Z', { rating: 3 }, { rating: 4 }),
    )
    expect(() =>
      appendEditLog(
        log,
        entry('e1', 's1', '2026-12-01T10:06:00.000Z', { rating: 3 }, { rating: 2 }),
      ),
    ).toThrow('append only')
  })

  it('returns one session oldest first, ties broken by id', () => {
    const log = [
      entry('b', 's1', '2026-12-01T10:05:00.000Z', { rating: 3 }, { rating: 4 }),
      entry('a', 's1', '2026-12-01T10:05:00.000Z', { rating: 4 }, { rating: 5 }),
      entry('c', 's2', '2026-12-01T09:00:00.000Z', { rating: 1 }, { rating: 2 }),
    ]
    expect(editsForSession(log, 's1').map((e) => e.id)).toEqual(['a', 'b'])
    expect(editsForSession(log, 's2').map((e) => e.id)).toEqual(['c'])
  })

  it('a chain of edits reads as complete', () => {
    const log = [
      entry(
        'e1',
        's1',
        '2026-12-01T10:05:00.000Z',
        { focusedSeconds: 1500 },
        { focusedSeconds: 1800 },
      ),
      entry(
        'e2',
        's1',
        '2026-12-01T11:05:00.000Z',
        { focusedSeconds: 1800 },
        { focusedSeconds: 2100 },
      ),
    ]
    expect(auditTrailIsComplete(log, 's1')).toBe(true)
  })

  it('an edit made off the log breaks the chain', () => {
    const log = [
      entry(
        'e1',
        's1',
        '2026-12-01T10:05:00.000Z',
        { focusedSeconds: 1500 },
        { focusedSeconds: 1800 },
      ),
      entry(
        'e2',
        's1',
        '2026-12-01T11:05:00.000Z',
        { focusedSeconds: 1950 },
        { focusedSeconds: 2100 },
      ),
    ]
    expect(auditTrailIsComplete(log, 's1')).toBe(false)
  })

  it('independent fields do not break each other s chain', () => {
    const log = [
      entry(
        'e1',
        's1',
        '2026-12-01T10:05:00.000Z',
        { focusedSeconds: 1500 },
        { focusedSeconds: 1800 },
      ),
      entry('e2', 's1', '2026-12-01T11:05:00.000Z', { rating: 3 }, { rating: 4 }),
    ]
    expect(auditTrailIsComplete(log, 's1')).toBe(true)
  })

  it('a session nobody edited is not excluded from league points', () => {
    expect(isExcludedFromLeague([], 's1')).toBe(false)
  })

  it('a hand edit excludes the session from league points', () => {
    const log = appendEditLog(
      [],
      entry('e1', 's1', '2026-12-01T10:05:00.000Z', { rating: 3 }, { rating: 4 }),
    )
    expect(isExcludedFromLeague(log, 's1')).toBe(true)
  })

  it('an import does not exclude, but a correction does', () => {
    const imported = appendEditLog(
      [],
      entry(
        'e1',
        's1',
        '2026-12-01T10:05:00.000Z',
        { focusedSeconds: 0 },
        { focusedSeconds: 1500 },
        'import',
      ),
    )
    expect(isExcludedFromLeague(imported, 's1')).toBe(false)
    const repaired = appendEditLog(
      [],
      entry(
        'e2',
        's2',
        '2026-12-01T10:05:00.000Z',
        { focusedSeconds: 0 },
        { focusedSeconds: 1500 },
        'repair',
        true,
      ),
    )
    expect(isExcludedFromLeague(repaired, 's2')).toBe(true)
  })

  it('one edited session never excludes another', () => {
    const log = appendEditLog(
      [],
      entry('e1', 's1', '2026-12-01T10:05:00.000Z', { rating: 3 }, { rating: 4 }),
    )
    expect(isExcludedFromLeague(log, 's2')).toBe(false)
  })

  it('summarizes count, fields and the edit window', () => {
    const log = [
      entry('e1', 's1', '2026-12-01T10:05:00.000Z', { rating: 3 }, { rating: 4 }),
      entry(
        'e2',
        's1',
        '2026-12-02T09:00:00.000Z',
        { focusedSeconds: 1500 },
        { focusedSeconds: 1800 },
      ),
    ]
    expect(summarizeEdits(log, 's1')).toEqual({
      edits: 2,
      fields: ['focusedSeconds', 'rating'],
      firstEditedAt: '2026-12-01T10:05:00.000Z',
      lastEditedAt: '2026-12-02T09:00:00.000Z',
      excludedFromLeague: true,
    })
  })

  it('an unedited session summarizes as empty', () => {
    expect(summarizeEdits([], 's1')).toEqual({
      edits: 0,
      fields: [],
      firstEditedAt: null,
      lastEditedAt: null,
      excludedFromLeague: false,
    })
  })

  it('the notice carries a count and field names, not a sentence', () => {
    const log = appendEditLog(
      [],
      entry('e1', 's1', '2026-12-01T10:05:00.000Z', { rating: 3 }, { rating: 4 }),
    )
    expect(editNotice(log, 's1')).toEqual({ count: 1, fields: ['rating'] })
    expect(editNotice([], 's1')).toBeNull()
  })

  it('the notice never carries note text, only that the note changed', () => {
    const log = appendEditLog(
      [],
      entry('e1', 's1', '2026-12-01T10:05:00.000Z', { noteId: 'note-1' }, { noteId: 'note-2' }),
    )
    const notice = editNotice(log, 's1')
    expect(notice).toEqual({ count: 1, fields: ['noteId'] })
    expect(JSON.stringify(log)).not.toContain('note text')
  })

  it('keeps entries for a session that was edited twice, both before values intact', () => {
    const log = [
      entry(
        'e1',
        's1',
        '2026-12-01T10:05:00.000Z',
        { focusedSeconds: 1500 },
        { focusedSeconds: 1800 },
      ),
      entry(
        'e2',
        's1',
        '2026-12-01T11:05:00.000Z',
        { focusedSeconds: 1800 },
        { focusedSeconds: 2100 },
      ),
    ]
    const entries = editsForSession(log, 's1')
    expect(entries[0]!.changes[0]!.before).toBe(1500)
    expect(entries[1]!.changes[0]!.before).toBe(1800)
  })
})
