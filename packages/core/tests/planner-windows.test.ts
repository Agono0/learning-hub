/** Exam window mode (AMB-506). */
import { describe, expect, it } from 'vitest'
import {
  DEFAULT_OTHER_CAPACITY,
  applyWindow,
  capacitySplit,
  mergeWindows,
  splitMinutes,
  weakTopicOrder,
  windowFor,
  windowState,
  windowWarning,
  type PlanWindow,
} from '../src/planner/windows'

const windowA: PlanWindow = {
  id: 'w-a',
  name: 'Biology',
  from: '2026-12-10',
  to: '2026-12-14',
  examId: 'exam-bio',
}

describe('merging windows', () => {
  it('merges overlapping windows with the earlier start and the later end, and names the merge', () => {
    const windowB: PlanWindow = {
      id: 'w-b',
      name: 'Chemistry',
      from: '2026-12-13',
      to: '2026-12-18',
    }
    const result = mergeWindows([windowB, windowA])
    expect(result.windows).toHaveLength(1)
    const merged = result.windows[0]
    expect(merged.from).toBe('2026-12-10')
    expect(merged.to).toBe('2026-12-18')
    expect(merged.name).toBe('Biology + Chemistry')
    expect(result.merges).toEqual([
      { ids: ['w-a', 'w-b'], from: '2026-12-10', to: '2026-12-18', name: 'Biology + Chemistry' },
    ])
  })

  it('leaves windows that do not touch alone, in start order', () => {
    const later: PlanWindow = { id: 'w-c', name: 'Physics', from: '2027-01-04', to: '2027-01-06' }
    const result = mergeWindows([later, windowA])
    expect(result.windows.map((w) => w.id)).toEqual(['w-a', 'w-c'])
    expect(result.merges).toEqual([])
  })

  it('keeps the tighter capacity split when two windows merge', () => {
    const tight: PlanWindow = { ...windowA, id: 'w-t', capacitySplit: 0.1 }
    const merged = mergeWindows([windowA, { ...tight, from: '2026-12-12', to: '2026-12-15' }])
    expect(merged.windows[0].capacitySplit).toBe(0.1)
  })
})

describe('a date against a window', () => {
  it('covers both ends and ends the day after the exam', () => {
    expect(windowFor('2026-12-10', [windowA])).not.toBeNull()
    expect(windowFor('2026-12-14', [windowA])).not.toBeNull()
    expect(windowFor('2026-12-15', [windowA])).toBeNull()
    expect(windowState('2026-12-09', windowA)).toBe('before')
    expect(windowState('2026-12-14', windowA)).toBe('active')
    expect(windowState('2026-12-15', windowA)).toBe('ended')
  })
})

describe('capacity', () => {
  it('caps non-exam work at thirty percent unless the learner changes it', () => {
    expect(DEFAULT_OTHER_CAPACITY).toBe(0.3)
    expect(capacitySplit(windowA)).toBe(0.3)
    expect(capacitySplit({ ...windowA, capacitySplit: 0.5 })).toBe(0.5)
    expect(capacitySplit({ ...windowA, capacitySplit: 4 })).toBe(1)
    expect(capacitySplit(null)).toBe(1)
  })

  it('divides a day of minutes in whole minutes', () => {
    expect(splitMinutes(200, windowA)).toEqual({ examMinutes: 140, otherMinutes: 60 })
    expect(splitMinutes(200, null)).toEqual({ examMinutes: 0, otherMinutes: 200 })
  })
})

describe('applying a window to a day', () => {
  const items = [
    { id: 'fixed', minutes: 60, examMaterial: false, fixed: true },
    { id: 'exam', minutes: 90, examMaterial: true },
    { id: 'reading', minutes: 40, examMaterial: false },
    { id: 'admin', minutes: 30, examMaterial: false },
  ]

  it('keeps exam material and fixed items, and defers the rest to the day after the window', () => {
    const result = applyWindow(items, windowA, 200)
    expect(result.kept).toEqual(['fixed', 'exam', 'reading'])
    expect(result.deferred).toEqual([{ id: 'admin', to: '2026-12-15', reason: 'capacity' }])
  })

  it('never deletes work: every item is either kept or deferred with a day', () => {
    const result = applyWindow(items, windowA, 60)
    expect(result.kept.length + result.deferred.length).toBe(items.length)
    expect(result.deferred.every((d) => d.to === '2026-12-15')).toBe(true)
  })

  it('changes nothing when there is no window', () => {
    const result = applyWindow(items, null, 200)
    expect(result.kept).toEqual(items.map((i) => i.id))
    expect(result.deferred).toEqual([])
  })
})

describe('weak topics', () => {
  it('schedules the weakest first and never more than twice a day', () => {
    const order = weakTopicOrder(
      [
        { id: 'strong', readiness: 0.9 },
        { id: 'weak', readiness: 0.2 },
        { id: 'mid', readiness: 0.5 },
      ],
      6,
    )
    expect(order[0]).toBe('weak')
    expect(order.filter((id) => id === 'weak')).toHaveLength(2)
    expect(order.filter((id) => id === 'strong')).toHaveLength(2)
    expect(order).toHaveLength(6)
  })

  it('stops when every topic has used its slots', () => {
    const order = weakTopicOrder([{ id: 'only', readiness: 0.1 }], 5)
    expect(order).toEqual(['only', 'only'])
  })
})

describe('a window with no exam material', () => {
  it('warns so the plan can offer an import', () => {
    expect(windowWarning(windowA, 0)).toBe('no-exam-material')
    expect(windowWarning(windowA, 3)).toBeNull()
    expect(windowWarning(null, 0)).toBeNull()
  })
})
