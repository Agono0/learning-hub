import { describe, expect, it } from 'vitest'
import {
  DEFAULT_CAPACITY_MINUTES,
  MAX_CAPACITY_MINUTES,
  MIN_CAPACITY_MINUTES,
  REVIEW_ESTIMATE_MINUTES,
  assemblePlan,
  capacityVerdict,
  clampCapacity,
  emptyDaySuggestions,
  inputsSummary,
  regenerationNeedsConfirmation,
  taskEntersPlan,
  type PlanInputs,
  type PlanTaskInput,
} from '../src/planner/inputs'

const task = (
  id: string,
  estimateMinutes: number,
  extra: Partial<PlanTaskInput> = {},
): PlanTaskInput => ({
  id,
  estimateMinutes,
  ...extra,
})

const day = '2026-12-01'

describe('clampCapacity', () => {
  it('defaults to two hours when nothing is set', () => {
    expect(clampCapacity()).toBe(DEFAULT_CAPACITY_MINUTES)
    expect(clampCapacity(Number.NaN)).toBe(DEFAULT_CAPACITY_MINUTES)
  })

  it('keeps capacity between thirty and six hundred minutes', () => {
    expect(clampCapacity(10)).toBe(MIN_CAPACITY_MINUTES)
    expect(clampCapacity(1000)).toBe(MAX_CAPACITY_MINUTES)
    expect(clampCapacity(118.6)).toBe(119)
  })
})

describe('taskEntersPlan', () => {
  it('takes a task the user marked today', () => {
    expect(taskEntersPlan(task('a', 20, { markedToday: true }), day)).toBe(true)
  })

  it('leaves out a task with no date', () => {
    expect(taskEntersPlan(task('a', 20), day)).toBe(false)
  })

  it('takes work due inside the horizon and work already past its date', () => {
    expect(taskEntersPlan(task('a', 20, { dueDate: '2026-12-08' }), day)).toBe(true)
    expect(taskEntersPlan(task('a', 20, { dueDate: '2026-11-20' }), day)).toBe(true)
  })

  it('leaves out work due past the horizon', () => {
    expect(taskEntersPlan(task('a', 20, { dueDate: '2026-12-09' }), day)).toBe(false)
  })
})

describe('assemblePlan', () => {
  it('estimates due reviews that were never measured and says so', () => {
    const plan = assemblePlan({ day, reviews: { count: 10 }, tasks: [], events: [] })
    expect(plan.reviews.estimated).toBe(true)
    expect(plan.reviews.minutes).toBe(10 * REVIEW_ESTIMATE_MINUTES)
  })

  it('uses measured review minutes without calling them an estimate', () => {
    const plan = assemblePlan({
      day,
      reviews: { count: 10, measuredMinutes: 42 },
      tasks: [],
      events: [],
    })
    expect(plan.reviews.estimated).toBe(false)
    expect(plan.reviews.minutes).toBe(42)
  })

  it('counts only the tasks that enter the plan', () => {
    const input: PlanInputs = {
      day,
      reviews: { count: 0 },
      tasks: [
        task('a', 30, { markedToday: true }),
        task('b', 40, { dueDate: '2027-06-01' }),
        task('c', 10, { dueDate: day }),
      ],
      events: [{ title: 'Standup', startMinute: 540, endMinute: 560 }],
    }
    const plan = assemblePlan(input)
    expect(plan.tasks.map((t) => t.id)).toEqual(['a', 'c'])
    expect(plan.plannedMinutes).toBe(40)
    expect(plan.events).toHaveLength(1)
  })

  it('shows the arithmetic the plan claims', () => {
    const plan = assemblePlan({
      day,
      reviews: { count: 42, measuredMinutes: 10 },
      tasks: [
        task('a', 36, { markedToday: true }),
        task('b', 36, { markedToday: true }),
        task('c', 36, { markedToday: true }),
      ],
      events: [],
      capacityMinutes: 120,
    })
    expect(inputsSummary(plan)).toBe('due 42, tasks 3, capacity 120 min, planned 118 min')
  })

  it('marks an estimated review count in the summary', () => {
    const plan = assemblePlan({ day, reviews: { count: 5 }, tasks: [], events: [] })
    expect(inputsSummary(plan)).toBe('due 5 (estimated), tasks 0, capacity 120 min, planned 10 min')
  })
})

describe('capacityVerdict', () => {
  it('does not warn at capacity', () => {
    expect(capacityVerdict(120, 120)).toEqual({ over: false, overBy: 0 })
  })

  it('does not warn within twenty percent', () => {
    expect(capacityVerdict(140, 120).over).toBe(false)
  })

  it('warns past twenty percent and says by how much', () => {
    const verdict = capacityVerdict(160, 120)
    expect(verdict.over).toBe(true)
    expect(verdict.overBy).toBe(40)
  })
})

describe('empty days and regeneration', () => {
  it('suggests three actions for an empty day', () => {
    const suggestions = emptyDaySuggestions()
    expect(suggestions).toHaveLength(3)
    expect(suggestions.map((s) => s.id)).toEqual(['add-task', 'start-review', 'set-capacity'])
  })

  it('asks before reshuffling a plan the user started', () => {
    expect(regenerationNeedsConfirmation(0)).toBe(false)
    expect(regenerationNeedsConfirmation(2)).toBe(true)
  })
})
