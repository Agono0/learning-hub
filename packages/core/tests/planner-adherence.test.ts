/** Adherence, carry over and replan (AMB-503). */
import { describe, expect, it } from 'vitest'
import {
  CARRY_FLAG_AFTER,
  adherence,
  carryOver,
  replan,
  undoReplan,
  unfinishedItems,
  type PlanItem,
} from '../src/planner/adherence'

const item = (over: Partial<PlanItem> & { id: string }): PlanItem => ({
  taskId: `task-${over.id}`,
  date: '2026-12-02',
  minutes: 30,
  state: 'pending',
  ...over,
})

describe('adherence', () => {
  it('has no figure for a day nobody planned', () => {
    expect(adherence([])).toEqual({ plannedMinutes: 0, completedMinutes: 0, percent: null })
  })

  it('counts a finished item in full and a partial one by the minutes it recorded', () => {
    const day = [
      item({ id: 'a', minutes: 60, state: 'done' }),
      item({ id: 'b', minutes: 40, state: 'partial', minutesDone: 10 }),
      item({ id: 'c', minutes: 20, state: 'pending' }),
    ]
    expect(adherence(day)).toEqual({ plannedMinutes: 120, completedMinutes: 70, percent: 58 })
  })

  it('never lets a partial item claim more than its own minutes', () => {
    const day = [item({ id: 'a', minutes: 30, state: 'partial', minutesDone: 90 })]
    expect(adherence(day).completedMinutes).toBe(30)
  })

  it('lists only the items still open', () => {
    const day = [
      item({ id: 'a', state: 'done' }),
      item({ id: 'b', state: 'pending' }),
      item({ id: 'c', state: 'partial', minutesDone: 5 }),
    ]
    expect(unfinishedItems(day).map((i) => i.id)).toEqual(['b', 'c'])
  })
})

describe('carry over', () => {
  it('keeps the date the item was first planned for and adds one carry', () => {
    const result = carryOver([item({ id: 'a', date: '2026-12-01' })])
    const carried = result.items[0]
    expect(result.carried).toEqual(['a'])
    expect(carried.state).toBe('carried')
    expect(carried.carryCount).toBe(1)
    expect(carried.date).toBe('2026-12-01')
  })

  it('flags an item on its third carry', () => {
    const result = carryOver([
      item({ id: 'a', carryCount: CARRY_FLAG_AFTER - 1 }),
      item({ id: 'b', carryCount: 0 }),
    ])
    expect(result.flagged).toEqual(['a'])
    expect(result.items.find((i) => i.id === 'a')!.carryCount).toBe(CARRY_FLAG_AFTER)
  })

  it('never carries one task twice', () => {
    const result = carryOver([
      item({ id: 'a', taskId: 'shared', date: '2026-12-01' }),
      item({ id: 'b', taskId: 'shared', date: '2026-12-01' }),
    ])
    expect(result.carried).toEqual(['a'])
    expect(result.items.find((i) => i.id === 'b')!.state).toBe('deferred')
  })

  it('leaves an archived task and a paused habit behind', () => {
    const result = carryOver(
      [item({ id: 'a', taskId: 'archived' }), item({ id: 'b', taskId: 'paused' })],
      { archivedTaskIds: ['archived'], pausedTaskIds: ['paused'] },
    )
    expect(result.carried).toEqual([])
    expect(result.skipped).toEqual(['a', 'b'])
    expect(result.items.every((i) => i.state === 'pending')).toBe(true)
  })

  it('does not carry what is already finished', () => {
    const result = carryOver([item({ id: 'a', state: 'done' })])
    expect(result.carried).toEqual([])
    expect(result.items[0].state).toBe('done')
  })
})

describe('replan', () => {
  const unfinished = [
    item({ id: 'today-light', minutes: 20, date: '2026-12-02' }),
    item({ id: 'old-heavy', minutes: 60, date: '2026-11-28', carryCount: 2 }),
    item({ id: 'today-heavy', minutes: 50, date: '2026-12-02' }),
  ]

  it('puts the item already carried first, then the earlier date', () => {
    const result = replan(unfinished, { remainingMinutes: 200 })
    expect(result.order).toEqual(['old-heavy', 'today-light', 'today-heavy'])
  })

  it('defers what does not fit the minutes left, and deletes nothing', () => {
    const result = replan(unfinished, { remainingMinutes: 70 })
    expect(result.order).toEqual(['old-heavy'])
    expect(result.deferred).toEqual(['today-light', 'today-heavy'])
  })

  it('only asks for what is left of a partial item', () => {
    const result = replan([item({ id: 'a', minutes: 60, state: 'partial', minutesDone: 50 })], {
      remainingMinutes: 15,
    })
    expect(result.order).toEqual(['a'])
  })

  it('leaves archived and paused tasks out of the new order', () => {
    const result = replan(unfinished, {
      remainingMinutes: 200,
      archivedTaskIds: ['task-old-heavy'],
    })
    expect(result.order).not.toContain('old-heavy')
    expect(result.deferred).not.toContain('old-heavy')
  })

  it('is one undo away', () => {
    const result = replan(unfinished, { remainingMinutes: 70 })
    expect(result.previous).toEqual(['today-light', 'old-heavy', 'today-heavy'])
    expect(undoReplan(result.previous)).toEqual(['today-light', 'old-heavy', 'today-heavy'])
  })
})
