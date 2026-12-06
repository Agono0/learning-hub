/**
 * Course authoring storage (spec 20.22 LMS-216..220, 20.26 LMS-241..245): a changelog line comes
 * back as the change that made it, a release note keeps the text an edit replaced and refuses an
 * edit after the window, a note can be withdrawn until it is read and not after, an author replies
 * once, an issue keeps every note it merged, and a report moves no mark by itself.
 */
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { beforeEach, describe, expect, it } from 'vitest'
import { initDb, setDb, type LearningHubDB } from '../src/index'
import {
  acceptItemReport,
  addCourseChangelogEntry,
  addCourseFeedbackNote,
  addItemReport,
  closeCourseFeedbackIssue,
  declineItemReport,
  editCourseReleaseNote,
  getCourseFeedbackReply,
  getCourseReleaseNote,
  getItemCorrection,
  getItemReport,
  listCourseChangelog,
  listCourseFeedback,
  listCourseFeedbackIssues,
  markCourseFeedbackRead,
  markItemReportOutcomeSeen,
  mergeCourseFeedbackIssue,
  pendingOutcomeReports,
  replyToCourseFeedback,
  saveCourseReleaseNote,
  withdrawCourseFeedbackNote,
} from '../src/repos/course-authoring'
import { ScopeConflictError } from '../src/repos/scope-guard'
import { createNote } from '@learning-hub/core/courses/release-note'
import { courseReleaseNotes } from '../src/schema/58-exam-disputes-question-flags-and-certificate'

let db: LearningHubDB
const ws = 'ws-1'
const course = 'c1'
const edition = 'e1'

beforeEach(async () => {
  db = await initDb({ path: join(mkdtempSync(join(tmpdir(), 'course-authoring-')), 'db.sqlite') })
  setDb(db)
})

describe('LMS-241 the changelog reads back what it stored', () => {
  it('stores a change with its values and its detail, oldest first', () => {
    addCourseChangelogEntry(
      {
        workspaceId: ws,
        courseId: course,
        edition,
        id: 'chg-1',
        at: '2026-12-04T00:00:00.000Z',
        change: { kind: 'added', entity: 'lesson', key: 'l1', label: 'Variables' },
      },
      db,
    )
    addCourseChangelogEntry(
      {
        workspaceId: ws,
        courseId: course,
        edition,
        id: 'chg-2',
        at: '2026-12-04T00:01:00.000Z',
        change: {
          kind: 'changed',
          entity: 'lesson',
          key: 'l1',
          label: 'Variables',
          field: 'minutes',
          before: 20,
          after: 30,
        },
      },
      db,
    )
    const changes = listCourseChangelog(ws, course, edition, db)
    expect(changes).toHaveLength(2)
    expect(changes[0]).toEqual({ kind: 'added', entity: 'lesson', key: 'l1', label: 'Variables' })
    expect(changes[1]!.before).toBe(20)
    expect(changes[1]!.after).toBe(30)
    expect(changes[1]!.field).toBe('minutes')
  })

  it('keeps one edition apart from another', () => {
    addCourseChangelogEntry(
      {
        workspaceId: ws,
        courseId: course,
        edition: 'e2',
        id: 'chg-3',
        at: '2026-12-04T00:00:00.000Z',
        change: { kind: 'removed', entity: 'exam', key: 'x1', label: 'Mock 1' },
      },
      db,
    )
    expect(listCourseChangelog(ws, course, edition, db)).toEqual([])
    expect(listCourseChangelog(ws, course, 'e2', db)).toHaveLength(1)
  })
})

describe('LMS-245 the release note', () => {
  it('saves once and edits inside the window, keeping the earlier text', () => {
    const at = 1_000_000
    saveCourseReleaseNote(
      {
        workspaceId: ws,
        id: `note:${course}:${edition}`,
        note: createNote({ courseId: course, edition, body: 'First words.', locale: 'en', at }),
      },
      db,
    )
    const edited = editCourseReleaseNote(
      { workspaceId: ws, courseId: course, edition, body: 'Better words.', at: at + 60_000 },
      db,
    )
    expect(edited.ok).toBe(true)
    if (!edited.ok) return
    expect(edited.note.body).toBe('Better words.')
    expect(edited.note.history).toEqual([{ body: 'First words.', at }])
    expect(getCourseReleaseNote(ws, course, edition, db)?.body).toBe('Better words.')
  })

  it('keeps the id the note was first saved with when it is edited (issue #3839)', () => {
    const at = 1_000_000
    saveCourseReleaseNote(
      {
        workspaceId: ws,
        id: 'note-first-id',
        note: createNote({ courseId: course, edition, body: 'First words.', locale: 'en', at }),
      },
      db,
    )
    const edited = editCourseReleaseNote(
      { workspaceId: ws, courseId: course, edition, body: 'Better words.', at: at + 60_000 },
      db,
    )
    expect(edited.ok).toBe(true)
    const rows = db.select().from(courseReleaseNotes).all()
    expect(rows).toHaveLength(1)
    expect(rows[0]?.id).toBe('note-first-id')
    expect(rows[0]?.body).toBe('Better words.')
  })

  it('refuses an edit after the ten minute window', () => {
    const at = 2_000_000
    saveCourseReleaseNote(
      {
        workspaceId: ws,
        id: `note:${course}:${edition}`,
        note: createNote({ courseId: course, edition, body: 'First words.', locale: 'en', at }),
      },
      db,
    )
    const late = editCourseReleaseNote(
      { workspaceId: ws, courseId: course, edition, body: 'Too late.', at: at + 11 * 60_000 },
      db,
    )
    expect(late).toEqual({ ok: false, refused: 'window-closed' })
    expect(getCourseReleaseNote(ws, course, edition, db)?.body).toBe('First words.')
  })

  it('refuses an edit on an edition with no note', () => {
    expect(
      editCourseReleaseNote({ workspaceId: ws, courseId: course, edition, body: 'x', at: 0 }, db),
    ).toEqual({ ok: false, refused: 'missing' })
  })
})

describe('LMS-216..218 feedback notes', () => {
  const send = (id: string, at: number, body = 'The second paragraph is unclear.') =>
    addCourseFeedbackNote(
      {
        workspaceId: ws,
        courseId: course,
        id,
        unitId: 'unit-1',
        edition,
        learnerId: 'learner-1',
        kind: 'unclear',
        body,
        at,
      },
      db,
    )

  it('stores a pending note and withdraws it until it is read', () => {
    const note = send('n1', 1000)
    expect(note.state).toBe('pending')
    const withdrawn = withdrawCourseFeedbackNote(
      { workspaceId: ws, courseId: course, id: 'n1' },
      db,
    )
    expect(withdrawn).toEqual({ ok: true, note: { ...note, state: 'withdrawn' } })
  })

  it('refuses a withdrawal after the author read it', () => {
    send('n2', 1000)
    const read = markCourseFeedbackRead(
      { workspaceId: ws, courseId: course, id: 'n2', at: 2000 },
      db,
    )
    expect(read?.state).toBe('read')
    expect(read?.readAt).toBe(2000)
    expect(withdrawCourseFeedbackNote({ workspaceId: ws, courseId: course, id: 'n2' }, db)).toEqual(
      {
        ok: false,
        refused: 'already-read',
      },
    )
  })

  it('replies once to the learner and refuses a second reply', () => {
    send('n3', 1000)
    const first = replyToCourseFeedback(
      {
        workspaceId: ws,
        id: 'r1',
        noteId: 'n3',
        authorId: 'author-1',
        body: 'Fixed it.',
        at: 2000,
      },
      db,
    )
    expect(first?.body).toBe('Fixed it.')
    expect(getCourseFeedbackReply(ws, 'n3', db)?.body).toBe('Fixed it.')
    const second = replyToCourseFeedback(
      { workspaceId: ws, id: 'r2', noteId: 'n3', authorId: 'author-1', body: 'Again.', at: 3000 },
      db,
    )
    expect(second).toBeNull()
    expect(getCourseFeedbackReply(ws, 'n3', db)?.body).toBe('Fixed it.')
  })

  it('lists a learner their own notes and an author the course notes', () => {
    send('n4', 1000)
    send('n5', 2000)
    expect(listCourseFeedback(ws, { learnerId: 'learner-1' }, db)).toHaveLength(2)
    expect(listCourseFeedback(ws, { learnerId: 'someone-else' }, db)).toEqual([])
    expect(listCourseFeedback(ws, { courseId: course }, db)).toHaveLength(2)
  })

  it('merges notes into one issue and closes it without dropping a note', () => {
    send('n6', 1000)
    send('n7', 2000)
    const issue = mergeCourseFeedbackIssue(
      {
        workspaceId: ws,
        courseId: course,
        issue: {
          id: 'unit-1:unclear:e1',
          unitId: 'unit-1',
          kind: 'unclear',
          edition,
          noteIds: [],
          state: 'open',
        },
        noteIds: ['n6', 'n7'],
        at: 3000,
      },
      db,
    )
    expect(issue.noteIds).toEqual(['n6', 'n7'])
    const closed = closeCourseFeedbackIssue(
      { workspaceId: ws, courseId: course, issue, reason: 'Rewritten', at: 4000 },
      db,
    )
    expect(closed.issue.state).toBe('closed')
    expect(closed.issue.reason).toBe('Rewritten')
    expect(closed.kept).toBe(2)
    expect(listCourseFeedback(ws, { courseId: course }, db)).toHaveLength(2)
  })
})

describe('LMS-219 reporting a wrong marked answer', () => {
  const report = () =>
    addItemReport(
      {
        workspaceId: ws,
        id: 'rep-1',
        itemId: 'q-1',
        bankVersion: 4,
        learnerId: 'learner-1',
        answer: 'B',
        at: 1000,
        bankOwnerId: 'owner-1',
      },
      db,
    )

  it('stores the report and changes no mark', () => {
    const sent = report()
    expect(sent.state).toBe('sent')
    expect(sent.bankVersion).toBe(4)
    expect(getItemReport(ws, 'rep-1', db)?.answer).toBe('B')
    expect(getItemCorrection(ws, 'q-1', db)).toBeNull()
  })

  it('accepts a report into one correction for new attempts', () => {
    report()
    const accepted = acceptItemReport(
      {
        workspaceId: ws,
        id: 'rep-1',
        correct: 'C',
        at: 2000,
        releasedRemarks: 3,
        correctionId: 'cor-1',
      },
      db,
    )
    expect(accepted?.remarks).toBe(3)
    expect(accepted?.report.state).toBe('accepted')
    expect(getItemCorrection(ws, 'q-1', db)).toEqual({
      itemId: 'q-1',
      correct: 'C',
      at: 2000,
      fromReportId: 'rep-1',
    })
    expect(getItemReport(ws, 'rep-1', db)?.state).toBe('accepted')
  })

  it('tells the learner the outcome once', () => {
    report()
    declineItemReport({ workspaceId: ws, id: 'rep-1' }, db)
    expect(pendingOutcomeReports(ws, 'learner-1', db).map((r) => r.id)).toEqual(['rep-1'])
    markItemReportOutcomeSeen({ workspaceId: ws, id: 'rep-1', at: 3000 }, db)
    expect(pendingOutcomeReports(ws, 'learner-1', db)).toEqual([])
  })
})

describe('a repeated client id is one note, and cannot move it (LMS-216)', () => {
  it('refuses a replay from another course, and leaves the stored note exactly as it was', () => {
    const first = {
      workspaceId: ws,
      courseId: course,
      id: 'n9',
      unitId: 'unit-1',
      edition,
      learnerId: 'learner-1',
      kind: 'unclear' as const,
      body: 'The second paragraph is unclear.',
      at: 1000,
    }
    addCourseFeedbackNote(first, db)
    const before = listCourseFeedback(ws, { courseId: course }, db)
    expect(before.map((n) => n.id)).toEqual(['n9'])

    // The same client id arrives again from another course. The row under that key is not this
    // caller's to rewrite, so the write is refused instead of re-pointing the note at course c2.
    expect(() =>
      addCourseFeedbackNote(
        {
          ...first,
          courseId: 'c2',
          unitId: 'unit-2',
          edition: 'e2',
          learnerId: 'learner-2',
          kind: 'error',
          body: 'Edited: the answer is wrong.',
          at: 2000,
        },
        db,
      ),
    ).toThrowError(ScopeConflictError)

    // Nothing moved, the fields an edit may change on its own note included.
    expect(listCourseFeedback(ws, { courseId: course }, db)).toEqual(before)
    expect(listCourseFeedback(ws, { courseId: 'c2' }, db)).toEqual([])
  })

  it('still takes the edit when the replay stays in the course the note was filed under', () => {
    const first = {
      workspaceId: ws,
      courseId: course,
      id: 'n9',
      unitId: 'unit-1',
      edition,
      learnerId: 'learner-1',
      kind: 'unclear' as const,
      body: 'The second paragraph is unclear.',
      at: 1000,
    }
    addCourseFeedbackNote(first, db)
    addCourseFeedbackNote(
      { ...first, kind: 'error', body: 'Edited: the answer is wrong.', at: 2000 },
      db,
    )
    const mine = listCourseFeedback(ws, { courseId: course }, db)
    expect(mine.map((n) => n.id)).toEqual(['n9'])
    const stored = mine[0]!
    expect(stored.unitId).toBe('unit-1')
    expect(stored.learnerId).toBe('learner-1')
    expect(stored.edition).toBe(edition)
    expect(stored.body).toBe('Edited: the answer is wrong.')
    expect(stored.kind).toBe('error')
    expect(stored.at).toBe(2000)
  })
})

describe('an issue id is built from request fields, so it cannot be aimed at another course (LMS-218)', () => {
  it('refuses a merge that names another course, and leaves the stored issue exactly as it was', () => {
    const issue = {
      id: 'unit-1:unclear:e1',
      unitId: 'unit-1',
      kind: 'unclear' as const,
      edition,
      noteIds: [] as string[],
      state: 'open' as const,
    }
    mergeCourseFeedbackIssue(
      { workspaceId: ws, courseId: course, issue, noteIds: ['n6'], at: 3000 },
      db,
    )
    const before = listCourseFeedbackIssues(ws, course, db)
    expect(before.map((i) => i.id)).toEqual(['unit-1:unclear:e1'])

    // The issue id is `unitId:kind:edition`, every part supplied by the request, so the same id can
    // arrive with another course id. The row it would reach belongs to the first course: refused.
    expect(() =>
      mergeCourseFeedbackIssue(
        {
          workspaceId: ws,
          courseId: 'c2',
          issue: { ...issue, unitId: 'unit-9', noteIds: ['n6'] },
          noteIds: ['n7'],
          at: 4000,
        },
        db,
      ),
    ).toThrowError(ScopeConflictError)

    expect(listCourseFeedbackIssues(ws, course, db)).toEqual(before)
    expect(listCourseFeedbackIssues(ws, 'c2', db)).toEqual([])
  })

  it('still takes the merge when the issue id arrives in the course it was opened on', () => {
    const issue = {
      id: 'unit-1:unclear:e1',
      unitId: 'unit-1',
      kind: 'unclear' as const,
      edition,
      noteIds: [] as string[],
      state: 'open' as const,
    }
    mergeCourseFeedbackIssue(
      { workspaceId: ws, courseId: course, issue, noteIds: ['n6'], at: 3000 },
      db,
    )
    const stored = listCourseFeedbackIssues(ws, course, db)[0]!
    mergeCourseFeedbackIssue(
      { workspaceId: ws, courseId: course, issue: stored, noteIds: ['n7'], at: 4000 },
      db,
    )
    const mine = listCourseFeedbackIssues(ws, course, db)
    expect(mine.map((i) => i.id)).toEqual(['unit-1:unclear:e1'])
    expect([...mine[0]!.noteIds].sort()).toEqual(['n6', 'n7'])
    expect(mine[0]!.unitId).toBe('unit-1')
  })
})
