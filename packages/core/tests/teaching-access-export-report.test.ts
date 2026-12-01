/** Teacher access, the gradebook export, the guardian report and cohort roles (LMS-053..056). */
import { describe, expect, it } from 'vitest'
import {
  TEACHER_HIDDEN,
  TEACHER_VISIBLE,
  VISIBILITY_LINE,
  deckAccess,
  forTeacher,
  mayReadLearner,
  reviewSummary,
} from '../src/teaching/access'
import {
  BOM,
  SNAPSHOT_NOTE,
  fileName,
  gradebookCsv,
  header,
  singleLearnerCsv,
} from '../src/teaching/export'
import {
  SENTENCE_MAX,
  buildReport,
  containsRanking,
  reportsAllowed,
  teacherSentence,
} from '../src/teaching/guardian-report'
import { can, exportTrail, removeRole, saveGrade, type AuditRow } from '../src/teaching/roles'

describe('teacher access', () => {
  it('drops every hidden key before the record leaves the handler', () => {
    const record = {
      lessonProgress: 4,
      grades: [3],
      journal: 'private',
      notes: 'private',
      deckCards: [],
    }
    const out = forTeacher(record)
    expect(out).toEqual({ lessonProgress: 4, grades: [3] })
    for (const key of TEACHER_HIDDEN) expect(key in out).toBe(false)
    expect(TEACHER_VISIBLE).toContain('attendance')
    expect(VISIBILITY_LINE).toContain('this course only')
  })

  it('refuses another cohort, another teacher and a withdrawn learner', () => {
    const scope = { teacherId: 't1', cohortIds: ['c1'] }
    expect(mayReadLearner({ scope, cohortId: 'c1', learnerCohortId: 'c1' })).toEqual({ ok: true })
    expect(mayReadLearner({ scope, cohortId: 'c1', learnerCohortId: 'c2' })).toEqual({
      ok: false,
      refused: 'cohort-mismatch',
    })
    expect(mayReadLearner({ scope, cohortId: 'c2', learnerCohortId: 'c2' })).toEqual({
      ok: false,
      refused: 'not-a-teacher-of-this-cohort',
    })
    expect(
      mayReadLearner({ scope, cohortId: 'c1', learnerCohortId: 'c1', withdrawn: true }),
    ).toEqual({
      ok: false,
      refused: 'withdrawn',
    })
  })

  it('treats a deck request as a question, not access', () => {
    const request = { learnerId: 'l1', teacherId: 't1', deckId: 'd1', at: 1 }
    expect(deckAccess({ ...request, state: 'requested' })).toBe(false)
    expect(deckAccess({ ...request, state: 'declined' })).toBe(false)
    expect(deckAccess({ ...request, state: 'accepted' })).toBe(true)
    expect(deckAccess(null)).toBe(false)
  })

  it('reports course deck review as a total', () => {
    expect(
      reviewSummary([
        { cardId: 'a', reviews: 2 },
        { cardId: 'b', reviews: 3 },
      ]),
    ).toEqual({ total: 5 })
  })
})

describe('gradebook export', () => {
  const exportedAt = new Date('2026-03-04T10:00:00Z')
  const columns = [
    { itemId: 'i1', label: 'Quiz 1' },
    { itemId: 'i2', label: 'Essay' },
  ]
  const rows = [
    { handle: 'agono', displayName: 'أحمد', marks: { i1: 8, i2: null }, total: 8, band: 'B' },
    { handle: 'nour', displayName: 'Nour, "N"', marks: { i1: 5, i2: 7 }, total: 12 },
  ]

  it('writes a UTF-8 file with a byte order mark and a header row', () => {
    const csv = gradebookCsv({
      cohortName: 'Cairo',
      exportedAt,
      columns,
      rows,
      includeNames: true,
      hasBand: true,
    })
    expect(csv.startsWith(BOM)).toBe(true)
    expect(csv.slice(BOM.length).split('\r\n')[0]).toBe('handle,name,Quiz 1,Essay,total,band')
    expect(header({ columns, includeNames: false, hasBand: false })).toEqual([
      'handle',
      'Quiz 1',
      'Essay',
      'total',
    ])
  })

  it('leaves a missing grade empty rather than zero', () => {
    const csv = gradebookCsv({
      cohortName: 'Cairo',
      exportedAt,
      columns,
      rows,
      includeNames: true,
      hasBand: true,
    })
    const line = csv.split('\r\n')[1]!
    expect(line).toContain('أحمد')
    expect(line.split(',')).toEqual(['agono', 'أحمد', '8', '', '8', 'B'])
  })

  it('keeps a comma or a quote inside one cell and never lets a name be a formula', () => {
    const csv = gradebookCsv({
      cohortName: 'Cairo',
      exportedAt,
      columns,
      rows,
      includeNames: true,
      hasBand: false,
    })
    expect(csv.split('\r\n')[2]).toContain('"Nour, ""N"""')
    const risky = gradebookCsv({
      cohortName: 'Cairo',
      exportedAt,
      columns,
      rows: [{ handle: 'x', displayName: '=SUM(A1)', marks: {}, total: 0 }],
      includeNames: true,
      hasBand: false,
    })
    expect(risky).toContain("'=SUM(A1)")
  })

  it('omits display names from a handle-only file', () => {
    const csv = gradebookCsv({
      cohortName: 'Cairo',
      exportedAt,
      columns,
      rows,
      includeNames: false,
      hasBand: false,
    })
    expect(csv).not.toContain('أحمد')
    expect(csv.slice(BOM.length).split('\r\n')[0]).toBe('handle,Quiz 1,Essay,total')
  })

  it('names the file after the cohort and the date, and says it is a snapshot', () => {
    expect(fileName('Cairo Evening', exportedAt)).toBe('cairo-evening-grades-2026-03-04.csv')
    expect(SNAPSHOT_NOTE).toContain('snapshot')
    const one = singleLearnerCsv({
      cohortName: 'Cairo',
      exportedAt,
      columns,
      row: rows[1]!,
      includeNames: true,
      hasBand: false,
    })
    expect(one.trim().split('\r\n')).toHaveLength(2)
  })
})

describe('guardian report', () => {
  const period = { periodStart: 1, periodEnd: 2 }

  it('sends a quiet notice when the period has nothing in it', () => {
    const quiet = buildReport({ ...period, completed: 0, overdue: [], lastGrade: null })
    expect(quiet.kind).toBe('quiet')
    const busy = buildReport({ ...period, completed: 2, overdue: [], lastGrade: null })
    expect(busy.kind).toBe('report')
  })

  it('cuts the teacher sentence at three hundred characters and never invents one', () => {
    expect(teacherSentence(undefined)).toBeUndefined()
    expect(teacherSentence('   ')).toBeUndefined()
    expect(teacherSentence('x'.repeat(SENTENCE_MAX + 20))).toHaveLength(SENTENCE_MAX)
  })

  it('spots ranking and prediction language', () => {
    expect(containsRanking('They sit in the 90th percentile.')).toBe(true)
    expect(containsRanking('Ranked top of the class')).toBe(true)
    expect(containsRanking('Finished two lessons and one essay is overdue.')).toBe(false)
  })

  it('sends nothing until the guardian setting is on', () => {
    expect(reportsAllowed(null)).toBe(false)
    expect(
      reportsAllowed({ learnerId: 'l1', guardianId: 'g1', enabled: false, changedAt: 1 }),
    ).toBe(false)
    expect(reportsAllowed({ learnerId: 'l1', guardianId: 'g1', enabled: true, changedAt: 1 })).toBe(
      true,
    )
  })
})

describe('cohort roles', () => {
  const audit = (over: Partial<AuditRow> = {}): AuditRow => ({
    id: 'a1',
    cohortId: 'c1',
    actorId: 'co',
    kind: 'grade.saved',
    targetId: 's1',
    before: null,
    after: { mark: 4 },
    at: 1,
    ...over,
  })

  it('keeps settings and enrollment to the owner and release away from an assistant', () => {
    expect(can('owner', 'settings')).toBe(true)
    expect(can('co-teacher', 'settings')).toBe(false)
    expect(can('co-teacher', 'release')).toBe(true)
    expect(can('assistant', 'release')).toBe(false)
    expect(can('assistant', 'draft-grade')).toBe(true)
  })

  it('refuses a second save and shows the first grade', () => {
    const out = saveGrade({
      role: 'co-teacher',
      submissionId: 's1',
      mark: 5,
      actor: 't2',
      at: 2,
      existing: { mark: 4, by: 't1' },
    })
    expect(out).toEqual({ ok: false, refused: 'conflict', first: { mark: 4, by: 't1' } })
    expect(
      saveGrade({ role: 'assistant', submissionId: 's1', mark: 5, actor: 't2', at: 2 }),
    ).toEqual({
      ok: false,
      refused: 'no-power',
    })
  })

  it('lets only the owner remove people, never the owner', () => {
    const roles = [
      { userId: 'o', role: 'owner' as const },
      { userId: 'co', role: 'co-teacher' as const },
    ]
    expect(removeRole(roles, { actorRole: 'co-teacher', target: roles[1]! })).toEqual({
      ok: false,
      refused: 'no-power',
    })
    expect(removeRole(roles, { actorRole: 'owner', target: roles[0]! })).toEqual({
      ok: false,
      refused: 'cannot-remove-owner',
    })
    const out = removeRole(roles, { actorRole: 'owner', target: roles[1]! })
    expect(out.ok && out.roles.map((r) => r.userId)).toEqual(['o'])
  })

  it('keeps a removed co-teacher attribution and exports the trail for the owner only', () => {
    const rows = [audit({ id: 'a1' }), audit({ id: 'a2', kind: 'grade.drafted', actorId: 'o' })]
    const exported = exportTrail(rows, 'owner')!
    expect(exported.map((r) => r.actorId)).toEqual(['co', 'o'])
    expect(exportTrail(rows, 'co-teacher')).toBeNull()
  })
})
