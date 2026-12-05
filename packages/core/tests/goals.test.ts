import { describe, expect, it } from 'vitest'
import {
  DEFAULT_GOAL,
  GOAL_MESSAGE_KEYS,
  activeSeconds,
  goalProgress,
  mergeGoals,
  pauseGoal,
  setGoal,
  type ReadingGoal,
  type ReadingTick,
} from '../src/reading/goals'
import { en } from '../src/i18n/catalogs/en'
import { ar } from '../src/i18n/catalogs/ar'

const AT = '2026-12-01T20:00:00.000Z'

function goal(over: Partial<ReadingGoal> = {}): ReadingGoal {
  return { unit: 'minutes', perWeek: 100, paused: false, updatedAt: AT, ...over }
}

describe('reading goals (BMK-005)', () => {
  it('is off by default', () => {
    expect(DEFAULT_GOAL).toBeNull()
    expect(goalProgress(null, 40)).toBeNull()
  })

  it('takes a target in pages or minutes, and refuses one that is not a number of them', () => {
    expect(setGoal({ unit: 'pages', perWeek: 20, updatedAt: AT })).toEqual({
      ok: true,
      goal: { unit: 'pages', perWeek: 20, paused: false, updatedAt: AT },
    })
    expect(setGoal({ unit: 'minutes', perWeek: 0, updatedAt: AT })).toEqual({
      ok: false,
      reason: 'bad-target',
    })
    expect(setGoal({ unit: 'hours' as 'minutes', perWeek: 5, updatedAt: AT })).toEqual({
      ok: false,
      reason: 'bad-unit',
    })
  })

  it('reports progress as a number and a bar, with nothing that scolds', () => {
    const progress = goalProgress(goal(), 40)
    expect(progress).toMatchObject({ done: 40, target: 100, percent: 40, remaining: 60 })
    const penalty = /behind|missed|streak|lazy|failed/i
    for (const key of GOAL_MESSAGE_KEYS) {
      expect(en[key], key).toBeTruthy()
      expect(ar[key], key).toBeTruthy()
      expect(en[key], key).not.toMatch(penalty)
    }
    expect(goalProgress(goal(), 140)?.messageKey).toBe('l6.goal.met')
  })

  it('has no penalty for a week that went by: a zero week reads as zero', () => {
    const progress = goalProgress(goal(), 0)
    expect(progress?.done).toBe(0)
    expect(progress?.percent).toBe(0)
    expect(progress?.messageKey).toBe('l6.goal.part')
  })

  it('counts only time in front of the page and not idle, at a thirty second cutoff', () => {
    const ticks: ReadingTick[] = [
      { at: 0, visible: true, active: true },
      { at: 10, visible: true, active: true },
      { at: 20, visible: true, active: true },
      { at: 80, visible: true, active: true },
      { at: 90, visible: false, active: true },
      { at: 100, visible: true, active: false },
      { at: 110, visible: true, active: true },
    ]
    // 0-10, 10-20 and 80-90 count; the 60 second gap, the hidden page and the idle sample do not.
    expect(activeSeconds(ticks)).toBe(30)
    expect(activeSeconds([{ at: 0, visible: true, active: true }])).toBe(0)
  })

  it('can be paused, and says so rather than counting nothing', () => {
    const paused = pauseGoal(goal(), true, '2026-12-02T08:00:00.000Z')
    expect(paused.paused).toBe(true)
    expect(goalProgress(paused, 30)?.messageKey).toBe('l6.goal.paused')
  })

  it('the newer edit wins when two devices moved the goal', () => {
    const local = goal({ perWeek: 100 })
    const remote = goal({ perWeek: 60, updatedAt: '2026-12-02T07:00:00.000Z' })
    expect(mergeGoals(local, remote)?.perWeek).toBe(60)
    // Order does not matter: the newer edit wins whichever side it arrives on.
    expect(mergeGoals(remote, local)?.perWeek).toBe(60)
    expect(mergeGoals(local, { ...remote, updatedAt: '2026-11-30T07:00:00.000Z' })?.perWeek).toBe(
      100,
    )
    expect(mergeGoals(null, remote)?.perWeek).toBe(60)
  })
})
