/**
 * Reminder catch-up (RMD-005): the window, the time-critical split, the key
 * format and what a dismiss acknowledges. Pure: `now` is passed in.
 */
import { describe, expect, it } from 'vitest'
import { MISSED_WINDOW_HOURS } from '../src/reminders/schedule'
import {
  buildCatchup,
  dismissIds,
  isReminderClass,
  isTimeCritical,
  parseReminderKey,
  planIds,
  reminderKey,
  type DueReminder,
} from '../src/reminders/catchup'

const NOW = Date.parse('2026-12-03T00:00:00Z')
const hoursAgo = (n: number) => NOW - n * 3_600_000

const task = (id: number, title: string, dueAt: number): DueReminder => ({
  id: reminderKey('task', id),
  kind: 'task',
  title,
  dueAt,
  sourceId: id,
})

describe('reminder keys (RMD-005 data)', () => {
  it('round-trips a key through its parser', () => {
    expect(reminderKey('task', 42)).toBe('task:42')
    expect(parseReminderKey('task:42')).toEqual({ kind: 'task', sourceId: 42 })
  })

  it('refuses a key it did not write', () => {
    for (const bad of ['', 'task', ':4', 'task:', 'nope:4', 'task:4x', 'task:-1']) {
      expect(parseReminderKey(bad)).toBeNull()
    }
  })

  it('knows the class list', () => {
    expect(isReminderClass('task')).toBe(true)
    expect(isReminderClass('exam')).toBe(true)
    expect(isReminderClass('chore')).toBe(false)
    expect(isReminderClass(7)).toBe(false)
  })
})

describe('time-critical classes (NTF-005)', () => {
  it('only an exam milestone is time-critical', () => {
    expect(isTimeCritical('exam')).toBe(true)
    expect(isTimeCritical('task')).toBe(false)
    expect(isTimeCritical('habit')).toBe(false)
    expect(isTimeCritical('study')).toBe(false)
  })
})

describe('buildCatchup (RMD-005 rule 1)', () => {
  it('is empty when nothing came due', () => {
    const plan = buildCatchup([], NOW)
    expect(plan).toMatchObject({ individual: [], group: [], total: 0, empty: true })
    expect(plan.windowHours).toBe(MISSED_WINDOW_HOURS)
  })

  it('three missed reminders yield one group, oldest first', () => {
    const plan = buildCatchup(
      [
        task(3, 'third', hoursAgo(1)),
        task(1, 'first', hoursAgo(5)),
        task(2, 'second', hoursAgo(3)),
      ],
      NOW,
    )
    expect(plan.individual).toEqual([])
    expect(plan.group.map((item) => item.title)).toEqual(['first', 'second', 'third'])
    expect(plan.total).toBe(3)
    expect(plan.empty).toBe(false)
  })

  it('carries the due moment as ISO so a client never re-derives it', () => {
    const plan = buildCatchup([task(1, 'one', hoursAgo(2))], NOW)
    expect(plan.group[0]!.dueIso).toBe(new Date(hoursAgo(2)).toISOString())
  })

  it('drops the future, the edge of the window and anything already acknowledged', () => {
    const plan = buildCatchup(
      [
        task(1, 'future', NOW + 60_000),
        task(2, 'edge', hoursAgo(24)),
        task(3, 'inside', hoursAgo(23)),
        { ...task(4, 'done', hoursAgo(2)), acknowledged: true },
      ],
      NOW,
    )
    expect(plan.group.map((item) => item.title)).toEqual(['edge', 'inside'])
  })

  it('shows a time-critical reminder alone and groups the rest (rule 2)', () => {
    const plan = buildCatchup(
      [
        { id: 'exam:9', kind: 'exam', title: 'Mock exam 3', dueAt: hoursAgo(4), sourceId: 9 },
        task(1, 'pay the bill', hoursAgo(2)),
      ],
      NOW,
    )
    expect(plan.individual.map((item) => item.title)).toEqual(['Mock exam 3'])
    expect(plan.individual[0]!.timeCritical).toBe(true)
    expect(plan.group.map((item) => item.title)).toEqual(['pay the bill'])
    expect(plan.total).toBe(2)
  })

  it('never lists the same reminder twice', () => {
    const plan = buildCatchup([task(1, 'one', hoursAgo(2)), task(1, 'one again', hoursAgo(2))], NOW)
    expect(plan.group).toHaveLength(1)
    expect(plan.group[0]!.title).toBe('one')
  })

  it('honours a shorter window', () => {
    const plan = buildCatchup([task(1, 'old', hoursAgo(5)), task(2, 'new', hoursAgo(1))], NOW, 2)
    expect(plan.group.map((item) => item.title)).toEqual(['new'])
    expect(plan.windowHours).toBe(2)
  })
})

describe('dismiss targets (RMD-005 rule 4)', () => {
  const plan = buildCatchup(
    [
      { id: 'exam:9', kind: 'exam', title: 'Mock exam 3', dueAt: hoursAgo(4), sourceId: 9 },
      task(1, 'one', hoursAgo(3)),
      task(2, 'two', hoursAgo(1)),
    ],
    NOW,
  )

  it('dismissing the group acknowledges everything it lists', () => {
    expect(dismissIds(plan, { kind: 'group' })).toEqual(['task:1', 'task:2'])
  })

  it('dismissing one item acknowledges only that item', () => {
    expect(dismissIds(plan, { kind: 'item', id: 'exam:9' })).toEqual(['exam:9'])
  })

  it('ignores an id that is not in the plan', () => {
    expect(dismissIds(plan, { kind: 'item', id: 'task:999' })).toEqual([])
  })

  it('all covers both surfaces', () => {
    expect(dismissIds(plan, { kind: 'all' })).toEqual(planIds(plan))
    expect(planIds(plan)).toEqual(['exam:9', 'task:1', 'task:2'])
  })
})
