import { describe, expect, it } from 'vitest'
import {
  canDeleteCourse,
  canEditSharedDeck,
  cardRemovalOutcome,
  deckReach,
  IMPORT_NEVER_CREATES_PLACEHOLDER,
  importDependencyRefs,
  importDependencyReport,
  importDraftState,
  unresolvedDependencies,
  unresolvedReferenceCopy,
  learnerTrackOrder,
  separatePrerequisiteLists,
  trackOrderMismatches,
  validateTrackMembership,
  canOpenCourse,
  conditionChangeImpact,
  prerequisiteStatuses,
  refusalMessage,
  validateNewPrerequisite,
  type CoursePrerequisite,
} from '../src/courses/dependencies'
import {
  afterTeacherDelete,
  mayDeleteRecord,
  retentionState,
  windowStatement,
} from '../src/courses/learner-record'

const p = (
  courseId: string,
  requiresCourseId: string,
  condition: 'completed' | 'passed' = 'completed',
): CoursePrerequisite => ({
  courseId,
  requiresCourseId,
  condition,
})

describe('validateNewPrerequisite', () => {
  it('refuses a three course cycle and shows the path', () => {
    const existing: CoursePrerequisite[] = [p('B', 'C'), p('C', 'A')]
    expect(validateNewPrerequisite(existing, p('A', 'B'))).toEqual({
      code: 'cycle',
      path: ['A', 'B', 'C', 'A'],
    })
  })
  it('refuses self, duplicate and a bad condition', () => {
    expect(validateNewPrerequisite([], p('A', 'A'))?.code).toBe('self')
    expect(validateNewPrerequisite([p('A', 'B')], p('A', 'B'))?.code).toBe('duplicate')
    expect(
      validateNewPrerequisite([], { courseId: 'A', requiresCourseId: 'B', condition: 'x' }),
    ).toEqual({
      code: 'bad_condition',
      condition: 'x',
    })
  })
  it('accepts a chain that does not loop', () => {
    expect(validateNewPrerequisite([p('B', 'C')], p('A', 'B'))).toBeNull()
  })
})

describe('prerequisite state and refusal', () => {
  const prereqs = [p('A', 'B', 'passed'), p('A', 'C'), p('A', 'D'), p('A', 'E')]
  const statuses = prerequisiteStatuses(
    'A',
    prereqs,
    {
      B: { completed: true, passed: false },
      C: { completed: false, passed: false, skipped: true },
      E: { completed: false, passed: false },
    },
    {
      B: { retired: false, enrollable: true },
      C: { retired: true, enrollable: false },
      D: { retired: false, enrollable: true },
      E: { retired: false, enrollable: false },
    },
  )
  it('reports each state', () => {
    expect(statuses.map((s) => s.state)).toEqual([
      'missing',
      'skipped_retired',
      'missing',
      'unavailable',
    ])
  })
  it('names the missing courses', () => {
    const d = canOpenCourse(statuses)
    expect(d.open).toBe(false)
    if (!d.open) {
      expect(refusalMessage(d.missing, (id) => `Course ${id}`)).toBe(
        'Pass "Course B" first. Complete "Course D" first. Complete "Course E" first.',
      )
    }
  })
  it('opens when all are met or skipped', () => {
    expect(
      canOpenCourse([{ requiresCourseId: 'C', condition: 'completed', state: 'skipped_retired' }]),
    ).toEqual({ open: true })
  })
})

describe('condition change and delete guard', () => {
  it('counts five enrolled: three keep access as exceptions', () => {
    const rec = (completed: boolean, passed: boolean) => ({ completed, passed })
    const impact = conditionChangeImpact('completed', 'passed', [
      { userId: 'u1', record: rec(true, false) },
      { userId: 'u2', record: rec(true, false) },
      { userId: 'u3', record: rec(true, false) },
      { userId: 'u4', record: rec(true, true) },
      { userId: 'u5', record: rec(false, false) },
    ])
    expect(impact.keepAsException).toEqual(['u1', 'u2', 'u3'])
    expect(impact.alreadyBlocked).toEqual(['u5'])
    expect(impact.willLose).toBe(0)
  })
  it('refuses deleting a depended-on course and lists dependents', () => {
    expect(canDeleteCourse('B', [p('A', 'B'), p('C', 'B'), p('A', 'D')])).toEqual({
      allowed: false,
      dependents: ['A', 'C'],
    })
    expect(canDeleteCourse('Z', [p('A', 'B')])).toEqual({ allowed: true })
  })
})

describe('learner record retention', () => {
  const DAY = 86_400_000
  const cfg = { windowDays: 100, warnDaysBefore: 10 }
  it('stays active while access continues', () => {
    expect(retentionState({ accessEndedAt: null, warnedAt: null, now: 5 }, cfg)).toEqual({
      phase: 'active',
    })
  })
  it('is readable inside the window and warns once', () => {
    const base = { accessEndedAt: 0, now: 95 * DAY }
    const s = retentionState({ ...base, warnedAt: null }, cfg)
    expect(s).toMatchObject({ phase: 'readable', daysLeft: 5, warnNow: true })
    const again = retentionState({ ...base, warnedAt: 94 * DAY }, cfg)
    expect(again).toMatchObject({ warnNow: false })
  })
  it('expires at the window end and only then may be deleted', () => {
    expect(mayDeleteRecord({ accessEndedAt: 0, warnedAt: 1, now: 99 * DAY }, cfg)).toBe(false)
    expect(mayDeleteRecord({ accessEndedAt: 0, warnedAt: 1, now: 100 * DAY }, cfg)).toBe(true)
  })
  it('states the window from the same config', () => {
    expect(windowStatement(cfg)).toContain('100 days')
  })
  it('keeps the learner copy after a teacher delete', () => {
    expect(afterTeacherDelete({ inCourseView: true, inLearnerRecord: true })).toEqual({
      inCourseView: false,
      inLearnerRecord: true,
    })
  })
})

describe('LMS-211 a deck that two courses use', () => {
  const arabic = { courseId: 'c1', title: 'Arabic One', language: 'ar', learnerCount: 12 }
  const english = { courseId: 'c2', title: 'English One', language: 'en', learnerCount: 5 }

  it('lists every course that uses the deck and the learners behind each', () => {
    const reach = deckReach(7, [english, arabic])
    expect(reach.shared).toBe(true)
    expect(reach.totalLearners).toBe(17)
    expect(reach.courses.map((c) => c.courseId)).toEqual(['c1', 'c2'])
  })

  it('calls a deck used by one course unshared', () => {
    const reach = deckReach(7, [arabic])
    expect(reach.shared).toBe(false)
    expect(reach.totalLearners).toBe(12)
  })

  it('states the deck language through the LMS-187 line', () => {
    expect(deckReach(7, [arabic, english]).languageKey).toBe('l9.lang.deckMixed')
    expect(deckReach(7, [arabic]).languageKey).toBe('l9.lang.deckOne')
    expect(deckReach(7, [{ ...arabic, language: null }]).languageKey).toBe('l9.lang.deckNone')
  })

  it('archives a removed card and keeps the history of learners who studied it', () => {
    const removal = cardRemovalOutcome(['u2', 'u1', 'u2'])
    expect(removal.archived).toBe(true)
    expect(removal.deleted).toBe(false)
    expect(removal.keepsHistoryFor).toEqual(['u1', 'u2'])
  })

  it('lets the owner edit and asks a co-author for the deck permission', () => {
    expect(
      canEditSharedDeck({ actorId: 'o1', deckOwnerId: 'o1', holdsDeckPermission: false }),
    ).toEqual({ allowed: true, as: 'owner' })
    expect(
      canEditSharedDeck({ actorId: 'a2', deckOwnerId: 'o1', holdsDeckPermission: true }),
    ).toEqual({ allowed: true, as: 'co-author' })
    const refused = canEditSharedDeck({
      actorId: 'a2',
      deckOwnerId: 'o1',
      holdsDeckPermission: false,
    })
    expect(refused.allowed).toBe(false)
    expect(refused.allowed === false && refused.code).toBe('needs_permission')
  })
})

describe('LMS-212 a track that orders courses with dependencies', () => {
  const members = [
    { courseId: 'basic', title: 'Basics', position: 0 },
    { courseId: 'advanced', title: 'Advanced', position: 1 },
    { courseId: 'extra', title: 'Extras', position: 2 },
  ]
  const reversed: CoursePrerequisite[] = [
    { courseId: 'basic', requiresCourseId: 'advanced', condition: 'passed' },
  ]

  it('states a reversed prerequisite and puts the prerequisite first for the learner', () => {
    const mismatches = trackOrderMismatches(members, reversed)
    expect(mismatches).toHaveLength(1)
    expect(mismatches[0]!.message).toBe(
      '"Basics" comes before "Advanced", which it requires. Learners see "Advanced" first.',
    )
    expect(learnerTrackOrder(members, reversed).map((m) => m.courseId)).toEqual([
      'advanced',
      'basic',
      'extra',
    ])
  })

  it('keeps the track order when no prerequisite contradicts it', () => {
    const forward: CoursePrerequisite[] = [
      { courseId: 'advanced', requiresCourseId: 'basic', condition: 'passed' },
    ]
    expect(trackOrderMismatches(members, forward)).toEqual([])
    expect(learnerTrackOrder(members, forward).map((m) => m.courseId)).toEqual([
      'basic',
      'advanced',
      'extra',
    ])
  })

  it('ignores prerequisites whose courses are not in the track', () => {
    const outside: CoursePrerequisite[] = [
      { courseId: 'elsewhere', requiresCourseId: 'advanced', condition: 'completed' },
    ]
    expect(trackOrderMismatches(members, outside)).toEqual([])
  })

  it('keeps every course when the order forms a cycle', () => {
    const cycle: CoursePrerequisite[] = [
      { courseId: 'basic', requiresCourseId: 'advanced', condition: 'passed' },
      { courseId: 'advanced', requiresCourseId: 'basic', condition: 'passed' },
    ]
    const order = learnerTrackOrder(members, cycle)
    expect(order.map((m) => m.courseId).sort()).toEqual(['advanced', 'basic', 'extra'])
  })

  it('refuses the same course twice and names it', () => {
    const refusal = validateTrackMembership([
      { courseId: 'basic', title: 'Basics' },
      { courseId: 'basic', title: 'Basics' },
    ])
    expect(refusal).toEqual({
      code: 'duplicate',
      courseId: 'basic',
      title: 'Basics',
      message: '"Basics" is already in this track.',
    })
    expect(validateTrackMembership([{ courseId: 'basic', title: 'Basics' }])).toBeNull()
  })

  it('keeps a track prerequisite apart from its courses prerequisites', () => {
    const all: CoursePrerequisite[] = [
      { courseId: 'track-9', requiresCourseId: 'intro', condition: 'completed' },
      { courseId: 'advanced', requiresCourseId: 'basic', condition: 'passed' },
    ]
    const lists = separatePrerequisiteLists('track-9', all)
    expect(lists.track.map((p) => p.requiresCourseId)).toEqual(['intro'])
    expect(lists.courses.map((p) => p.requiresCourseId)).toEqual(['basic'])
  })
})

describe('LMS-213 importing a course whose dependencies are missing', () => {
  const refs = importDependencyRefs({
    requiresCourses: ['intro-stats', 'algebra'],
    questionBankRef: 'Midterm bank',
  })

  it('lists every dependency the document names, courses first', () => {
    expect(refs).toEqual([
      { kind: 'course', name: 'intro-stats' },
      { kind: 'course', name: 'algebra' },
      { kind: 'bank', name: 'Midterm bank' },
    ])
    expect(importDependencyRefs({})).toEqual([])
  })

  it('names each unresolved dependency by kind and name', () => {
    const unresolved = unresolvedDependencies(refs, {
      courses: ['algebra'],
      banks: [],
    })
    expect(unresolved.map((u) => [u.kind, u.name])).toEqual([
      ['course', 'intro-stats'],
      ['bank', 'Midterm bank'],
    ])
    expect(unresolved[0]!.message).toContain('"intro-stats"')
    expect(unresolved[1]!.message).toContain('copied instead')
  })

  it('keeps the course a draft and refuses publishing while a prerequisite is missing', () => {
    const unresolved = unresolvedDependencies(refs, { courses: ['algebra'], banks: [] })
    const state = importDraftState(unresolved)
    expect(state.draft).toBe(true)
    expect(state.publishRefusal).toContain('"intro-stats"')
  })

  it('does not block publishing when only a bank is missing, and clears once linked', () => {
    expect(
      importDraftState(
        unresolvedDependencies(refs, { courses: ['intro-stats', 'algebra'], banks: [] }),
      ),
    ).toEqual({
      draft: false,
      publishRefusal: null,
    })
    expect(importDraftState([])).toEqual({ draft: false, publishRefusal: null })
  })

  it('copies an unresolved reference instead of leaving it dangling', () => {
    expect(unresolvedReferenceCopy('bank')).toBe('copy_items')
    expect(unresolvedReferenceCopy('deck')).toBe('new_deck')
    expect(IMPORT_NEVER_CREATES_PLACEHOLDER.createsPlaceholderCourse).toBe(false)
  })
})

describe('LMS-213 the import report in one call', () => {
  it('reports unresolved prerequisites and the draft state together', () => {
    const report = importDependencyReport(
      { requiresCourses: ['intro-stats'], questionBankRef: 'Midterm bank' },
      { courses: [], banks: [] },
    )
    expect(report.draft).toBe(true)
    expect(report.publishRefusal).toContain('"intro-stats"')
    expect(report.unresolved).toHaveLength(2)
  })

  it('is clear when every dependency resolves', () => {
    const report = importDependencyReport(
      { requiresCourses: ['intro-stats'], questionBankRef: 'Midterm bank' },
      { courses: ['intro-stats'], banks: ['Midterm bank'] },
    )
    expect(report).toEqual({ unresolved: [], draft: false, publishRefusal: null })
  })
})
