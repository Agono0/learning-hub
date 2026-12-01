import { describe, expect, it } from 'vitest'
import {
  DEFAULT_WINDOW_CAPACITY_SPLIT,
  WEAK_TOPIC_DAILY_LIMIT,
  activeWindows,
  mergeWindows,
  nonExamCapacity,
  planWindowDay,
  windowCovers,
  windowEnded,
  type PlanWindow,
  type WindowItem,
} from '../src/planner/windows.js'

const window = (
  id: string,
  fromDate: string,
  toDate: string,
  extra: Partial<PlanWindow> = {},
): PlanWindow => ({
  id,
  name: `Window ${id}`,
  fromDate,
  toDate,
  ...extra,
})

const item = (id: string, minutes: number, extra: Partial<WindowItem> = {}): WindowItem => ({
  id,
  minutes,
  ...extra,
})

describe('windowCovers and windowEnded (AMB-506 rule 5)', () => {
  const w = window('a', '2026-12-05', '2026-12-12')

  it('covers both ends inclusive', () => {
    expect(windowCovers(w, '2026-12-05')).toBe(true)
    expect(windowCovers(w, '2026-12-12')).toBe(true)
    expect(windowCovers(w, '2026-12-04')).toBe(false)
    expect(windowCovers(w, '2026-12-13')).toBe(false)
  })

  it('ends the day after the exam date, not on it', () => {
    expect(windowEnded(w, '2026-12-12')).toBe(false)
    expect(windowEnded(w, '2026-12-13')).toBe(true)
  })

  it('lists only the windows running on a day', () => {
    const windows = [
      window('a', '2026-12-01', '2026-12-05'),
      window('b', '2026-12-06', '2026-12-09'),
    ]
    expect(activeWindows(windows, '2026-12-06').map((x) => x.id)).toEqual(['b'])
  })
})

describe('mergeWindows (AMB-506 rule 6)', () => {
  it('merges two overlapping windows into the earlier start and later end', () => {
    const merged = mergeWindows([
      window('a', '2026-12-01', '2026-12-08'),
      window('b', '2026-12-05', '2026-12-12'),
    ])
    expect(merged).toHaveLength(1)
    expect(merged[0].fromDate).toBe('2026-12-01')
    expect(merged[0].toDate).toBe('2026-12-12')
    expect(merged[0].mergedFrom).toEqual(['a', 'b'])
  })

  it('gives the same answer whatever order the windows arrive in', () => {
    const a = window('a', '2026-12-01', '2026-12-08')
    const b = window('b', '2026-12-05', '2026-12-12')
    expect(mergeWindows([a, b])).toEqual(mergeWindows([b, a]))
  })

  it('keeps separate windows apart', () => {
    const merged = mergeWindows([
      window('a', '2026-12-01', '2026-12-03'),
      window('b', '2026-12-05', '2026-12-08'),
    ])
    expect(merged).toHaveLength(2)
  })

  it('takes the tighter capacity split when two windows merge', () => {
    const merged = mergeWindows([
      window('a', '2026-12-01', '2026-12-08', { capacitySplit: 0.5 }),
      window('b', '2026-12-05', '2026-12-12', { capacitySplit: 0.2 }),
    ])
    expect(merged[0].capacitySplit).toBe(0.2)
  })

  it('defaults the split to thirty percent', () => {
    expect(mergeWindows([window('a', '2026-12-01', '2026-12-08')])[0].capacitySplit).toBe(
      DEFAULT_WINDOW_CAPACITY_SPLIT,
    )
  })
})

describe('nonExamCapacity (AMB-506 rule 2)', () => {
  it('keeps thirty percent of the day by default and follows the split the user set', () => {
    expect(nonExamCapacity(600)).toBe(180)
    expect(nonExamCapacity(600, 0.5)).toBe(300)
  })

  it('clamps a split outside zero to one', () => {
    expect(nonExamCapacity(600, 2)).toBe(600)
    expect(nonExamCapacity(600, -1)).toBe(0)
  })
})

describe('planWindowDay (AMB-506 rules 3, 4 and 7)', () => {
  it('schedules weak topics before the rest of the exam material', () => {
    const plan = planWindowDay(
      [item('plain', 30, { exam: true }), item('weak', 30, { exam: true, weakTopic: true })],
      120,
    )
    expect(plan.scheduled.map((i) => i.id)).toEqual(['weak', 'plain'])
  })

  it('never schedules a weak topic more than twice', () => {
    expect(WEAK_TOPIC_DAILY_LIMIT).toBe(2)
    const plan = planWindowDay(
      [
        item('w1', 10, { exam: true, weakTopic: true }),
        item('w2', 10, { exam: true, weakTopic: true }),
        item('w3', 10, { exam: true, weakTopic: true }),
      ],
      600,
    )
    expect(plan.scheduled).toHaveLength(2)
    expect(plan.cappedWeakTopics).toEqual(['w3'])
  })

  it('defers non exam work past the split and never deletes it', () => {
    const plan = planWindowDay(
      [item('exam', 300, { exam: true }), item('other1', 120), item('other2', 120)],
      600,
      0.3,
    )
    // Thirty percent of 600 is 180 non exam minutes: the first 120 fits, the second does not.
    expect(nonExamCapacity(600, 0.3)).toBe(180)
    expect(plan.scheduled.map((i) => i.id)).toEqual(['exam', 'other1'])
    expect(plan.deferred.map((i) => i.id)).toEqual(['other2'])
    expect(plan.scheduled.length + plan.deferred.length).toBe(3)
  })

  it('defers exam material that does not fit the day', () => {
    const plan = planWindowDay([item('big', 400, { exam: true })], 300)
    expect(plan.scheduled).toEqual([])
    expect(plan.deferred.map((i) => i.id)).toEqual(['big'])
  })

  it('warns when the window has no exam material', () => {
    expect(planWindowDay([item('other', 30)], 600).needsMaterial).toBe(true)
    expect(planWindowDay([item('exam', 30, { exam: true })], 600).needsMaterial).toBe(false)
  })
})
