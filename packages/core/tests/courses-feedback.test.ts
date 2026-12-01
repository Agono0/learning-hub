/** Learner feedback on a unit and the author's inbox (LMS-216..220). */
import { describe, expect, it } from 'vitest'
import {
  KINDS,
  FEEDBACK_NOTE_MAX,
  authorSees,
  checkFeedbackNote,
  closeIssue,
  createFeedbackNote,
  fixMessages,
  groupNotes,
  inbox,
  lengthStatement,
  markRead,
  mergeNotes,
  noteCounts,
  reply,
  withdrawNote,
  type Note,
} from '../src/courses/feedback'

const note = (over: Partial<Note> = {}): Note => ({
  id: 'n1',
  unitId: 'u1',
  edition: '2026-spring',
  learnerId: 'l1',
  kind: 'unclear',
  body: 'The second example lost me.',
  state: 'sent',
  at: 10,
  ...over,
})

describe('a learner note', () => {
  it('allows three kinds and nothing else', () => {
    expect(KINDS).toEqual(['unclear', 'error', 'suggestion'])
    expect(checkFeedbackNote({ kind: 'unclear', body: 'x' })).toBeNull()
    expect(checkFeedbackNote({ kind: 'rating', body: 'x' })).toBe('unknown-kind')
  })

  it('refuses a note over a thousand characters and says how far over it is', () => {
    expect(checkFeedbackNote({ kind: 'error', body: 'x'.repeat(FEEDBACK_NOTE_MAX) })).toBeNull()
    expect(checkFeedbackNote({ kind: 'error', body: 'x'.repeat(FEEDBACK_NOTE_MAX + 1) })).toBe(
      'too-long',
    )
    expect(lengthStatement('x'.repeat(1001))).toBe('1001 of 1000 characters')
  })

  it('refuses an empty note', () => {
    expect(checkFeedbackNote({ kind: 'error', body: '   ' })).toBe('empty')
  })

  it('stamps the edition the learner was on and starts pending', () => {
    const created = createFeedbackNote({
      id: 'n1',
      unitId: 'u1',
      edition: '2026-spring',
      learnerId: 'l1',
      kind: 'error',
      body: 'The answer key is wrong.',
      at: 10,
    })
    expect(created.state).toBe('pending')
    expect(created.edition).toBe('2026-spring')
  })

  it('withdraws until the author reads it and refuses after', () => {
    const sent = note()
    const out = withdrawNote(sent)
    expect(out.ok && out.note.state).toBe('withdrawn')
    expect(withdrawNote(markRead(sent, 20))).toEqual({ ok: false, refused: 'already-read' })
  })

  it('is anonymous by default and named only when the learner chose to share', () => {
    expect(authorSees(note())).toEqual({ anonymous: true })
    expect(authorSees(note({ shareName: true }))).toEqual({ learnerId: 'l1' })
  })
})

describe("the author's inbox", () => {
  const courseIdOfUnit = (unitId: string): string | null => (unitId.startsWith('u') ? 'c1' : null)

  it('shows only the author’s own courses, grouped by unit and newest first', () => {
    const groups = inbox({
      notes: [
        note({ id: 'a', at: 10 }),
        note({ id: 'b', at: 30 }),
        note({ id: 'c', unitId: 'u2', at: 20 }),
      ],
      authorCourseIds: ['c1'],
      courseIdOfUnit,
    })
    expect(groups).toHaveLength(2)
    const first = groups.find((g) => g.unitId === 'u1')!
    expect(first.notes.map((n) => n.id)).toEqual(['b', 'a'])
    expect(first.unread).toBe(2)
  })

  it('gives another author an empty inbox', () => {
    expect(inbox({ notes: [note()], authorCourseIds: ['c2'], courseIdOfUnit })).toEqual([])
  })

  it('counts unread and drops a withdrawn note', () => {
    const groups = inbox({
      notes: [
        note({ id: 'a' }),
        note({ id: 'b', state: 'withdrawn' }),
        note({ id: 'c', state: 'read' }),
      ],
      authorCourseIds: ['c1'],
      courseIdOfUnit,
    })
    expect(groups[0]!.count).toBe(2)
    expect(groups[0]!.unread).toBe(1)
  })

  it('replies to that learner only, and refuses an empty or over-long reply', () => {
    const out = reply({ note: note(), authorId: 't1', body: 'Fixed in the next edition.', at: 40 })
    expect(out).toEqual({
      noteId: 'n1',
      authorId: 't1',
      body: 'Fixed in the next edition.',
      at: 40,
    })
    expect(reply({ note: note(), authorId: 't1', body: '  ', at: 40 })).toBeNull()
    expect(
      reply({ note: note(), authorId: 't1', body: 'x'.repeat(FEEDBACK_NOTE_MAX + 1), at: 40 }),
    ).toBeNull()
  })
})

describe('grouping notes into one issue', () => {
  const notes = [
    note({ id: 'a', learnerId: 'l1' }),
    note({ id: 'b', learnerId: 'l2' }),
    note({ id: 'c', learnerId: 'l1' }),
    note({ id: 'd', kind: 'error' }),
  ]

  it('groups by unit, kind and edition without a model', () => {
    const issues = groupNotes(notes)
    expect(issues).toHaveLength(2)
    expect(issues.find((i) => i.kind === 'unclear')!.noteIds).toEqual(['a', 'b', 'c'])
    expect(issues.find((i) => i.kind === 'error')!.noteIds).toEqual(['d'])
  })

  it('merging keeps every note and closing never deletes one', () => {
    const issue = groupNotes(notes).find((i) => i.kind === 'unclear')!
    const merged = mergeNotes(issue, ['d'])
    expect(merged.noteIds).toEqual(['a', 'b', 'c', 'd'])
    const closed = closeIssue(merged, 'Reworded the example.', notes)
    expect(closed.issue.state).toBe('closed')
    expect(closed.issue.reason).toBe('Reworded the example.')
    expect(closed.kept).toBe(4)
  })

  it('tells each learner once when the fix ships', () => {
    const issue = groupNotes(notes).find((i) => i.kind === 'unclear')!
    expect(fixMessages(issue, notes)).toEqual([{ learnerId: 'l1' }, { learnerId: 'l2' }])
  })

  it('counts by kind for the author, with no rating anywhere', () => {
    expect(noteCounts(notes)).toEqual({ byKind: { unclear: 3, error: 1, suggestion: 0 } })
  })
})
