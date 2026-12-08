/**
 * The planner's one clock, as rules (direction B).
 *
 * The page's shape depends on two pure answers: where a minute sits on the 06:00-23:00 rail, and
 * which single action the day is asking for. Both are tested here rather than through a mounted
 * page, because a wrong answer is a wrong button, and a button is the thing this rewrite is about.
 */
import { describe, expect, it } from 'vitest'
import {
  CLOCK_WINDOW,
  clockHeight,
  clockPercent,
  clockVisible,
  dayMeasures,
  primaryAction,
} from '../src/components/planner/planner-day-clock'

const block = (over: Partial<Parameters<typeof primaryAction>[0]['blocks'][number]> = {}) => ({
  id: 1,
  startMinute: 9 * 60,
  endMinute: 10 * 60,
  status: null,
  ...over,
})

describe('the day rail', () => {
  it('puts the window’s own hours at its ends', () => {
    expect(clockPercent(CLOCK_WINDOW.startMinute)).toBe(0)
    expect(clockPercent(CLOCK_WINDOW.endMinute)).toBe(100)
    expect(clockPercent(12 * 60)).toBeCloseTo(((720 - 360) / (1380 - 360)) * 100, 5)
  })

  it('clamps a minute outside the window instead of drawing off the rail', () => {
    expect(clockPercent(2 * 60)).toBe(0)
    expect(clockPercent(25 * 60)).toBe(100)
    expect(clockHeight(9 * 60, 8 * 60)).toBe(0)
  })

  it('only draws now inside the window', () => {
    expect(clockVisible(5 * 60)).toBe(false)
    expect(clockVisible(9 * 60)).toBe(true)
    expect(clockVisible(24 * 60)).toBe(false)
  })
})

describe('the one action the day asks for', () => {
  it('starts the block that is already running, whatever else is on the day', () => {
    const action = primaryAction({
      nowMinute: 9 * 60 + 30,
      blocks: [
        block({ id: 7, startMinute: 9 * 60, endMinute: 10 * 60, status: 'in-progress' }),
        block({ id: 8, startMinute: 11 * 60, endMinute: 12 * 60 }),
      ],
    })
    expect(action).toEqual({ kind: 'start', blockId: '7' })
  })

  it('starts the next block that has not ended yet', () => {
    const action = primaryAction({
      nowMinute: 9 * 60,
      blocks: [
        block({ id: 1, startMinute: 8 * 60, endMinute: 8 * 60 + 45, status: 'done' }),
        block({ id: 2, startMinute: 9 * 60 + 30, endMinute: 10 * 60 + 30 }),
      ],
    })
    expect(action).toEqual({ kind: 'start', blockId: '2' })
  })

  it('does not offer a block whose time has passed', () => {
    const action = primaryAction({
      nowMinute: 13 * 60,
      blocks: [block({ id: 3, startMinute: 9 * 60, endMinute: 10 * 60 })],
    })
    expect(action.kind).toBe('plan')
  })

  it('sends the learner to the week when nothing is left to start', () => {
    expect(
      primaryAction({
        nowMinute: 12 * 60,
        blocks: [block({ id: 4, startMinute: 9 * 60, endMinute: 10 * 60, status: 'done' })],
      }).kind,
    ).toBe('plan')
    expect(primaryAction({ nowMinute: 12 * 60, blocks: [] }).kind).toBe('plan')
  })
})

describe('the day’s numbers', () => {
  it('counts a finished block by what it ran, and a planned one by what it asked for', () => {
    const measures = dayMeasures([
      { id: 1, startMinute: 480, endMinute: 525, minutes: 45, status: 'done', actualSeconds: 1800 },
      { id: 2, startMinute: 570, endMinute: 630, minutes: 60, status: null },
    ])
    expect(measures).toEqual({ planned: 105, done: 30, left: 1 })
  })

  it('counts a finished block with no recorded seconds as its planned length', () => {
    const measures = dayMeasures([
      { id: 1, startMinute: 480, endMinute: 525, minutes: 45, status: 'done', actualSeconds: null },
    ])
    expect(measures).toEqual({ planned: 45, done: 45, left: 0 })
  })
})
