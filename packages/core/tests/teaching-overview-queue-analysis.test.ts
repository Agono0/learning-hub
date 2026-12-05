/** Class overview, marking queue and question analysis (LMS-050, LMS-051, LMS-052). */
import { describe, expect, it } from 'vitest'
import {
  SMALL_COHORT,
  band,
  attentionReason,
  overview,
  sortLearners,
  type LearnerProgress,
} from '../src/teaching/overview'
import {
  buildQueue,
  nextAfterSave,
  orderQueue,
  restoreDraft,
  saveDraft,
  type QueueItem,
} from '../src/teaching/marking-queue'
import {
  DISTRACTOR_SHARE,
  REVIEW_SHARE,
  SMALL_SAMPLE,
  analyseQuestion,
  totalAnswered,
} from '../src/teaching/analysis'

const NOW = 1_700_000_000_000
const DAY = 24 * 60 * 60 * 1000

const learner = (over: Partial<LearnerProgress> = {}): LearnerProgress => ({
  learnerId: 'l1',
  done: 3,
  total: 10,
  expected: 3,
  lastActiveAt: NOW - DAY,
  ...over,
})

describe('class overview', () => {
  it('bands by progress against the cohort dates, not against each other', () => {
    expect(band(learner({ done: 0 }))).toBe('not-started')
    expect(band(learner({ done: 2, expected: 3 }))).toBe('behind')
    expect(band(learner({ done: 3, expected: 3 }))).toBe('on-pace')
    expect(band(learner({ done: 4, expected: 3 }))).toBe('ahead')
  })

  it('hides the bands for a cohort smaller than five and still shows attention', () => {
    const small = Array.from({ length: SMALL_COHORT - 1 }, (_, i) =>
      learner({ learnerId: `l${i}`, done: i === 0 ? 0 : 3 }),
    )
    const out = overview({ learners: small, openAssignments: 2, now: NOW })
    expect(out.bands).toBeNull()
    expect(out.attention).toEqual([{ learnerId: 'l0', reason: 'nothing-submitted' }])
    expect(out.learners).toBe(SMALL_COHORT - 1)
  })

  it('counts the bands for a cohort at the threshold', () => {
    const cohort = [
      learner({ learnerId: 'a', done: 0 }),
      learner({ learnerId: 'b', done: 1, expected: 3 }),
      learner({ learnerId: 'c', done: 3, expected: 3 }),
      learner({ learnerId: 'd', done: 5, expected: 3 }),
      learner({ learnerId: 'e', done: 3, expected: 3 }),
    ]
    const out = overview({ learners: cohort, openAssignments: 1, now: NOW })
    expect(out.bands).toEqual({ 'not-started': 1, behind: 1, 'on-pace': 2, ahead: 1 })
    expect(out.sortableBy).toEqual(['name', 'last-activity'])
  })

  it('names a reason for attention and skips a learner who asked to be left out', () => {
    expect(attentionReason(learner({ done: 0 }), NOW)).toBe('nothing-submitted')
    expect(attentionReason(learner({ lastActiveAt: NOW - 15 * DAY }), NOW)).toBe('two-weeks-idle')
    expect(attentionReason(learner({ recentMarks: [0.3, 0.2] }), NOW)).toBe('failing')
    expect(attentionReason(learner({ recentMarks: [0.3, 0.9] }), NOW)).toBeNull()
    expect(attentionReason(learner({ done: 0, excluded: true }), NOW)).toBeNull()
  })

  it('counts excluded learners separately', () => {
    const out = overview({
      learners: [learner(), learner({ learnerId: 'l2', excluded: true })],
      openAssignments: 0,
      now: NOW,
    })
    expect(out.learners).toBe(1)
    expect(out.excluded).toBe(1)
  })

  it('offers name and last activity ordering only, never a grade order', () => {
    const rows = [
      { name: 'B', lastActiveAt: NOW - DAY },
      { name: 'A', lastActiveAt: NOW },
    ]
    expect(sortLearners(rows, 'name').map((r) => r.name)).toEqual(['A', 'B'])
    expect(sortLearners(rows, 'last-activity').map((r) => r.name)).toEqual(['A', 'B'])
  })
})

describe('marking queue', () => {
  const item = (over: Partial<QueueItem> = {}): QueueItem => ({
    submissionId: 's1',
    assignmentId: 'a1',
    learnerName: 'Nour',
    attempt: 1,
    dueAt: NOW,
    submittedAt: NOW,
    ...over,
  })

  it('orders by due date then submission time', () => {
    const late = item({ submissionId: 'late', dueAt: NOW + DAY })
    const early = item({ submissionId: 'early', dueAt: NOW - DAY })
    const sameDayLater = item({ submissionId: 'second', dueAt: NOW - DAY, submittedAt: NOW + 5 })
    expect(orderQueue([late, sameDayLater, early]).map((i) => i.submissionId)).toEqual([
      'early',
      'second',
      'late',
    ])
  })

  it('skips a co-teacher grade unless the teacher asked to review it', () => {
    const items = [item({ submissionId: 's1', gradedBy: 'co' }), item({ submissionId: 's2' })]
    const skipped = buildQueue({ items, teacherId: 't1', reviewOthers: false })
    expect(skipped.entries[0]!.skipped).toBe(true)
    expect(skipped.remaining).toBe(1)
    const reviewed = buildQueue({ items, teacherId: 't1', reviewOthers: true })
    expect(reviewed.entries[0]!.skipped).toBe(false)
  })

  it('counts what is left and advances past an item that failed to load', () => {
    const queue = buildQueue({
      items: [
        item({ submissionId: 's1' }),
        item({ submissionId: 's2', loadError: 'timeout' }),
        item({ submissionId: 's3' }),
      ],
      teacherId: 't1',
      reviewOthers: false,
    })
    expect(queue.remaining).toBe(3)
    expect(nextAfterSave(queue.entries, 's1')?.item.submissionId).toBe('s2')
  })

  it('restores the draft of the item in progress', () => {
    const draft = { submissionId: 's1', marks: { q1: 2 }, comment: 'half', updatedAt: NOW }
    const saved = saveDraft([], draft)
    expect(restoreDraft(saved, 's1')).toEqual(draft)
    expect(restoreDraft(saved, 's2')).toBeNull()
    const replaced = saveDraft(saved, { ...draft, comment: 'full', updatedAt: NOW + 1 })
    expect(replaced).toHaveLength(1)
    expect(replaced[0]!.comment).toBe('full')
  })
})

describe('question analysis', () => {
  const question = (answers: string[]) => ({
    questionId: 'q1',
    options: ['a', 'b', 'c', 'd'],
    correct: 'a',
    answers,
  })

  it('sums the option counts to the attempts', () => {
    const out = analyseQuestion(question(['a', 'b', 'a', 'c', 'a']))
    expect(totalAnswered(out)).toBe(5)
    expect(out.attempts).toBe(5)
    expect(out.options.find((o) => o.correct)?.count).toBe(3)
  })

  it('flags a distractor above thirty percent and not one below', () => {
    const above = analyseQuestion(question(['a', 'a', 'a', 'a', 'a', 'a', 'b', 'b', 'b', 'b']))
    expect(above.flags?.misconception).toBe('b')
    const atTheLine = analyseQuestion(question(['a', 'a', 'a', 'a', 'a', 'a', 'a', 'b', 'b', 'b']))
    expect(atTheLine.flags?.misconception).toBeNull()
    const below = analyseQuestion(question(['a', 'a', 'a', 'a', 'a', 'a', 'a', 'b', 'b', 'c']))
    expect(below.flags?.misconception).toBeNull()
    expect(DISTRACTOR_SHARE).toBe(0.3)
  })

  it('flags a question few people answered correctly', () => {
    const out = analyseQuestion(question(['a', 'b', 'b', 'c', 'd', 'd']))
    expect(out.review).toBe(true)
    expect(REVIEW_SHARE).toBe(0.2)
  })

  it('shows counts and no flags on a small sample', () => {
    const out = analyseQuestion(question(['a', 'b', 'b', 'c']))
    expect(out.flags).toBeNull()
    expect(out.review).toBe(false)
    expect(totalAnswered(out)).toBe(4)
    expect(SMALL_SAMPLE).toBe(5)
  })

  it('says when a question was edited after attempts exist', () => {
    const out = analyseQuestion({
      ...question(['a', 'b', 'a', 'c', 'a']),
      editedAfterAttempts: true,
    })
    expect(out.editedAfterAttempts).toBe(true)
  })
})
