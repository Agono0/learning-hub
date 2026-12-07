/** What an author sees about a unit's confusion (LMS-222) and the no-rating guards (LMS-220). */
import { describe, expect, it } from 'vitest'
import type { Note } from '../src/courses/feedback'
import {
  MIN_ATTEMPTS_FOR_FIGURE,
  buildFeedbackInsight,
  feedbackInsightText,
  feedbackItemFigure,
  medianNoteCount,
} from '../src/courses/feedback-insight'
import {
  findFeedbackInExport,
  findRatingFields,
  mayReceiveFeedbackText,
  notesDeletedWithAccount,
} from '../src/courses/feedback-guards'

const DAY = 86_400_000
const NOW = 100 * DAY
let seq = 0
const note = (unitId: string, over: Partial<Note> = {}): Note => ({
  id: `n${++seq}`,
  unitId,
  edition: 'e1',
  learnerId: `l${seq}`,
  kind: 'unclear',
  body: 'x',
  state: 'sent',
  at: NOW - DAY,
  ...over,
})

describe('the ten attempt floor (rule 2, 8)', () => {
  it('shows not enough data at 9 attempts and a figure at 10', () => {
    expect(MIN_ATTEMPTS_FOR_FIGURE).toBe(10)
    expect(feedbackItemFigure({ itemId: 'i', attempts: 9, wrong: 9 })).toEqual({
      itemId: 'i',
      attempts: 9,
      enough: false,
    })
    expect(feedbackItemFigure({ itemId: 'i', attempts: 10, wrong: 4 })).toEqual({
      itemId: 'i',
      attempts: 10,
      enough: true,
      wrongPercent: 40,
    })
  })
  it('clamps a wrong count outside 0..attempts', () => {
    expect(feedbackItemFigure({ itemId: 'i', attempts: 10, wrong: 99 })).toMatchObject({
      wrongPercent: 100,
    })
    expect(feedbackItemFigure({ itemId: 'i', attempts: 10, wrong: -3 })).toMatchObject({
      wrongPercent: 0,
    })
  })
})

describe('the flag (rules 3, 4, 7)', () => {
  const notes = [
    ...[1, 2, 3, 4].map(() => note('u1')),
    note('u2'),
    note('u3', { kind: 'error' }),
    note('u3', { kind: 'error' }),
    note('u3', { kind: 'suggestion' }),
  ]
  const insight = buildFeedbackInsight({
    unitIds: ['u1', 'u2', 'u3'],
    notes,
    items: {
      u1: [
        { itemId: 'a', attempts: 12, wrong: 6 },
        { itemId: 'b', attempts: 3, wrong: 3 },
      ],
    },
    windowDays: 90,
    now: NOW,
  })
  it("flags only units above the median of the author's own units", () => {
    expect(insight.median).toBe(3)
    expect(insight.units.map((u) => [u.unitId, u.noteCount, u.high])).toEqual([
      ['u1', 4, true],
      ['u2', 1, false],
      ['u3', 3, false],
    ])
  })
  it('names what to check per kind, most notes first, and never what to change', () => {
    const wide = buildFeedbackInsight({
      unitIds: ['u3', 'u4'],
      notes,
      items: {},
      windowDays: 90,
      now: NOW,
    })
    expect(wide.units[0]!.checks).toEqual(['answer-key', 'example-or-order'])
    expect(JSON.stringify(wide)).not.toMatch(/rewrite|replace|delete|remove/i)
  })
  it('puts items beside the notes, with the floor applied', () => {
    expect(insight.units[0]!.items).toEqual([
      { itemId: 'a', attempts: 12, enough: true, wrongPercent: 50 },
      { itemId: 'b', attempts: 3, enough: false },
    ])
  })
  it("compares only against the units it was given: a note on another author's unit changes nothing", () => {
    const noisy = buildFeedbackInsight({
      unitIds: ['u1', 'u2', 'u3'],
      notes: [...notes, ...Array.from({ length: 50 }, () => note('someone-elses-unit'))],
      items: {},
      windowDays: 90,
      now: NOW,
    })
    expect(noisy.median).toBe(insight.median)
    expect(noisy.units.map((u) => u.high)).toEqual(insight.units.map((u) => u.high))
    expect(Object.keys(noisy)).toEqual([
      'windowDays',
      'median',
      'medianUnits',
      'unitsWithNotes',
      'examItems',
      'attemptsCounted',
      'attemptsOtherVersion',
      'units',
    ])
  })
  it('counts nothing outside the data window or withdrawn', () => {
    const r = buildFeedbackInsight({
      unitIds: ['u1'],
      notes: [note('u1', { at: NOW - 40 * DAY }), note('u1', { state: 'withdrawn' }), note('u1')],
      items: {},
      windowDays: 30,
      now: NOW,
    })
    expect(r.windowDays).toBe(30)
    expect(r.units[0]!.noteCount).toBe(1)
  })
  it('a unit with no notes while others have some is not high', () => {
    const r = buildFeedbackInsight({
      unitIds: ['a', 'b'],
      notes: [],
      items: {},
      windowDays: 30,
      now: NOW,
    })
    expect(r.units.every((u) => !u.high)).toBe(true)
  })
})

describe('median', () => {
  it('handles empty, odd and even lists', () => {
    expect(medianNoteCount([])).toBe(0)
    expect(medianNoteCount([5, 1, 3])).toBe(3)
    expect(medianNoteCount([4, 1, 3, 2])).toBe(2.5)
  })
})

describe('the plain text export (rule 6)', () => {
  const insight = buildFeedbackInsight({
    unitIds: ['u1'],
    notes: [note('u1'), note('u1')],
    items: { u1: [{ itemId: 'a', attempts: 2, wrong: 1 }] },
    windowDays: 60,
    now: NOW,
  })
  const words = {
    title: (d: number) => `Notes, last ${d} days`,
    unit: (u: string, n: number, high: boolean) => `${u}: ${n}${high ? ' (high)' : ''}`,
    item: (f: { itemId: string; enough: boolean }) =>
      `${f.itemId} ${f.enough ? 'figure' : 'not enough data'}`,
    check: (c: string) => `check ${c}`,
  }
  it('goes to an author only', () => {
    expect(feedbackInsightText(insight, { id: 'a1', authorIds: ['a1'] }, words)).toBe(
      'Notes, last 60 days\n\nu1: 2\n  a not enough data',
    )
    expect(feedbackInsightText(insight, { id: 'l9', authorIds: ['a1'] }, words)).toBeNull()
  })
})

describe('feedback is never a public score (LMS-220)', () => {
  it('finds a rating-shaped field at any depth, and nothing in a clean response', () => {
    expect(findRatingFields({ course: { id: 1, stats: [{ stars: 5 }] }, rank: 2 })).toEqual([
      '$.course.stats[0].stars',
      '$.rank',
    ])
    expect(
      findRatingFields({ inbox: [{ unitId: 'u', count: 3 }], noteCounts: { unclear: 1 } }),
    ).toEqual([])
    expect(findRatingFields(null)).toEqual([])
  })
  it('finds feedback riding in a course export', () => {
    expect(findFeedbackInExport({ course: { units: [{ id: 1, feedback: [] }] } })).toEqual([
      '$.course.units[0].feedback',
    ])
    expect(findFeedbackInExport({ course: { units: [{ id: 1 }] }, spec: {} })).toEqual([])
  })
  it("deletes a learner's own notes with the account and no one else's", () => {
    const ns = [note('u', { learnerId: 'a', id: 'x1' }), note('u', { learnerId: 'b', id: 'x2' })]
    expect(notesDeletedWithAccount(ns, 'a')).toEqual(['x1'])
  })
  it('lets feedback text reach only the learner, the author and the local queue', () => {
    expect(mayReceiveFeedbackText('course-author')).toBe(true)
    expect(mayReceiveFeedbackText('local-queue')).toBe(true)
    expect(mayReceiveFeedbackText('model')).toBe(false)
    expect(mayReceiveFeedbackText('analytics-vendor')).toBe(false)
  })
})

describe('the exam items and the median basis (LMS-222 rules 1, 2, 3)', () => {
  const built = () =>
    buildFeedbackInsight({
      unitIds: ['u1', 'u2', 'u3'],
      notes: [note('u1'), note('u1')],
      items: {},
      examItems: [{ itemId: 'q1', attempts: 12, wrong: 3 }],
      attemptsCounted: 12,
      attemptsOtherVersion: 2,
      windowDays: 30,
      now: NOW,
    })

  it('carries the exam items course-wide and says how the median was taken', () => {
    const r = built()
    expect(r.examItems).toEqual([{ itemId: 'q1', attempts: 12, enough: true, wrongPercent: 25 }])
    expect(r.medianUnits).toBe(3)
    expect(r.unitsWithNotes).toBe(1)
    // Two of three units are silent, so the median is zero: the view has to say so.
    expect(r.median).toBe(0)
    expect(r.attemptsCounted).toBe(12)
    expect(r.attemptsOtherVersion).toBe(2)
  })

  it('puts the exam items in the export only when the caller words them', () => {
    const words = {
      title: () => 'T',
      unit: (u: string) => u,
      item: (f: { itemId: string }) => f.itemId,
      check: (c: string) => c,
      medianBasis: (units: number, withNotes: number) => `over ${units}, ${withNotes} noted`,
      itemsTitle: (n: number) => `items ${n}`,
      otherVersion: (n: number) => `${n} older`,
    }
    const text = feedbackInsightText(built(), { id: 'a1', authorIds: ['a1'] }, words) ?? ''
    expect(text).toContain('items 1')
    expect(text).toContain('q1')
    expect(text).toContain('2 older')
    expect(text).toContain('over 3, 1 noted')
    // Without the words the export stays the notes alone.
    const notesOnly = feedbackInsightText(
      built(),
      { id: 'a1', authorIds: ['a1'] },
      { title: () => 'T', unit: (u: string) => u, item: () => '', check: (c: string) => c },
    )
    expect(notesOnly).not.toContain('q1')
  })
})
