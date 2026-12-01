import { describe, expect, it } from 'vitest'
import {
  CARRY_FLAG_AFTER,
  adherence,
  carryForward,
  closeDay,
  replan,
  type PlanItem,
} from '../src/planner/adherence.js'

const item = (id: string, extra: Partial<PlanItem> = {}): PlanItem => ({
  id,
  taskId: `task-${id}`,
  date: '2026-12-01',
  state: 'planned',
  plannedMinutes: 30,
  carryCount: 0,
  ...extra,
})

describe('closeDay (AMB-503 rule 1)', () => {
  it('groups what was done, partly done, carried and dropped', () => {
    const result = closeDay([
      item('a', { state: 'done' }),
      item('b', { state: 'partial', spentMinutes: 10 }),
      item('c', { state: 'carried', carryCount: 1 }),
      item('d', { state: 'dropped' }),
      item('e'),
    ])
    expect(result.done.map((i) => i.id)).toEqual(['a'])
    expect(result.partial.map((i) => i.id)).toEqual(['b'])
    expect(result.carried.map((i) => i.id)).toEqual(['c'])
    expect(result.dropped.map((i) => i.id)).toEqual(['d'])
  })
})

describe('carryForward (AMB-503 rules 2, 3 and 7)', () => {
  it('carries an unfinished item without duplicating it', () => {
    const result = carryForward([item('a')])
    expect(result.items).toHaveLength(1)
    expect(result.items[0].id).toBe('a')
    expect(result.items[0].taskId).toBe('task-a')
    expect(result.items[0].carryCount).toBe(1)
    expect(result.items[0].state).toBe('carried')
    expect(result.carried).toEqual(['a'])
  })

  it('keeps the original date', () => {
    expect(carryForward([item('a')]).items[0].date).toBe('2026-12-01')
  })

  it('flags an item at three carries', () => {
    expect(CARRY_FLAG_AFTER).toBe(3)
    const result = carryForward([item('a', { carryCount: 2 })])
    expect(result.flagged).toEqual(['a'])
    expect(result.items[0].carryCount).toBe(3)
  })

  it('does not flag an item at two carries', () => {
    expect(carryForward([item('a', { carryCount: 1 })]).flagged).toEqual([])
  })

  it('never resurrects a paused habit or an archived task', () => {
    const result = carryForward([item('a', { paused: true }), item('b', { archived: true })])
    expect(result.carried).toEqual([])
    expect(result.skipped.sort()).toEqual(['a', 'b'])
    expect(result.items.every((i) => i.state === 'planned')).toBe(true)
  })

  it('leaves a finished item alone', () => {
    const result = carryForward([item('a', { state: 'done' })])
    expect(result.carried).toEqual([])
    expect(result.items[0].carryCount).toBe(0)
  })
})

describe('adherence (AMB-503 rules 5 and 6)', () => {
  it('reports planned and completed minutes with a percentage', () => {
    const result = adherence([
      item('a', { state: 'done', plannedMinutes: 30 }),
      item('b', { state: 'partial', plannedMinutes: 30, spentMinutes: 15 }),
      item('c', { plannedMinutes: 30 }),
    ])
    expect(result).toEqual({ plannedMinutes: 90, completedMinutes: 45, percent: 50 })
  })

  it('has no figure for a day with no plan', () => {
    expect(adherence([])).toBeNull()
  })

  it('has no figure when nothing was planned in minutes', () => {
    expect(adherence([item('a', { plannedMinutes: 0 })])).toBeNull()
  })

  it('never goes above a hundred percent', () => {
    const result = adherence([item('a', { state: 'done', plannedMinutes: 30, spentMinutes: 90 })])
    expect(result!.percent).toBe(100)
  })
})

describe('replan (AMB-503 rules 4 and 7)', () => {
  it('orders the unfinished items within the remaining capacity and keeps the old order for undo', () => {
    const items = [item('a', { plannedMinutes: 30 }), item('b', { plannedMinutes: 30 })]
    const result = replan(items, 40)
    expect(result.order.map((i) => i.id)).toEqual(['a'])
    expect(result.usedMinutes).toBe(30)
    expect(result.leftOut.map((i) => i.id)).toEqual(['b'])
    expect(result.undo).toEqual(items)
  })

  it('counts only the minutes left on a partial item', () => {
    const result = replan(
      [item('a', { state: 'partial', plannedMinutes: 30, spentMinutes: 20 })],
      30,
    )
    expect(result.usedMinutes).toBe(10)
    expect(result.order).toHaveLength(1)
  })

  it('leaves finished, paused and archived items out', () => {
    const result = replan(
      [
        item('a', { state: 'done' }),
        item('b', { paused: true }),
        item('c', { archived: true }),
        item('d'),
      ],
      120,
    )
    expect(result.order.map((i) => i.id)).toEqual(['d'])
  })

  it('never exceeds the capacity it was given', () => {
    const result = replan(
      [item('a', { plannedMinutes: 45 }), item('b', { plannedMinutes: 45 })],
      60,
    )
    expect(result.usedMinutes).toBeLessThanOrEqual(60)
  })
})
