import { describe, expect, it } from 'vitest'
import {
  BREAK_PROMPT,
  EXTENSION_MINUTES,
  LONG_BREAK_MINUTES,
  MIN_BLOCK_MINUTES,
  SHORT_BREAK_MINUTES,
  blockEndMinute,
  blockLengthFor,
  breakMinutesFor,
  extensionOffer,
  groupSmallItems,
  shapeDay,
  skipBreak,
  type FixedEvent,
  type PlanTask,
} from '../src/planner/blocks'

const task = (
  id: string,
  kind: PlanTask['kind'],
  estimateMinutes: number,
  deepWork?: boolean,
): PlanTask => ({
  id,
  kind,
  estimateMinutes,
  deepWork,
})

const standup: FixedEvent = { title: 'Standup', startMinute: 540, endMinute: 560 }

describe('blockLengthFor', () => {
  it('takes the length from the task kind', () => {
    expect(blockLengthFor('review')).toBe(25)
    expect(blockLengthFor('new-material')).toBe(50)
    expect(blockLengthFor('writing')).toBe(90)
  })

  it('lets a preset the user picked win over the kind', () => {
    expect(blockLengthFor('writing', 'short')).toBe(25)
    expect(blockLengthFor('review', 'long')).toBe(90)
  })
})

describe('breakMinutesFor', () => {
  it('gives five minutes after 25 and 50 minute blocks', () => {
    expect(breakMinutesFor(25)).toBe(SHORT_BREAK_MINUTES)
    expect(breakMinutesFor(50, 3)).toBe(SHORT_BREAK_MINUTES)
  })

  it('gives the long break only after two 90 minute blocks in a row', () => {
    expect(breakMinutesFor(90, 1)).toBe(SHORT_BREAK_MINUTES)
    expect(breakMinutesFor(90, 2)).toBe(LONG_BREAK_MINUTES)
  })
})

describe('groupSmallItems', () => {
  it('groups two small tasks into one block', () => {
    const blocks = groupSmallItems([task('a', 'review', 8), task('b', 'reading', 6)])
    expect(blocks).toHaveLength(1)
    expect(blocks[0]?.taskIds).toEqual(['a', 'b'])
    expect(blocks[0]?.estimateMinutes).toBe(14)
  })

  it('leaves a small task alone when the next one is not small', () => {
    const blocks = groupSmallItems([task('a', 'review', 8), task('b', 'writing', 60)])
    expect(blocks.map((block) => block.taskIds)).toEqual([['a'], ['b']])
  })

  it('keeps the order of the tasks', () => {
    const blocks = groupSmallItems([
      task('a', 'review', 20),
      task('b', 'review', 5),
      task('c', 'review', 5),
    ])
    expect(blocks.map((block) => block.taskIds)).toEqual([['a'], ['b', 'c']])
  })
})

describe('shapeDay', () => {
  it('never crosses a fixed event: it shortens into the room before it', () => {
    const busy: FixedEvent[] = [{ title: 'Lecture', startMinute: 570, endMinute: 600 }]
    const result = shapeDay([task('a', 'new-material', 50)], busy, { startMinute: 540 })
    expect(result.blocks).toHaveLength(1)
    expect(result.blocks[0]?.startMinute).toBe(540)
    expect(result.blocks[0]?.endMinute).toBe(570)
    expect(result.blocks[0]?.minutes).toBe(30)
  })

  it('never crosses a fixed event: it moves past it when the room is too small', () => {
    const result = shapeDay([task('a', 'new-material', 50)], [standup], { startMinute: 540 })
    expect(result.blocks[0]?.startMinute).toBe(560)
    expect(result.blocks[0]?.minutes).toBe(50)
  })

  it('alternates blocks and breaks and totals the time', () => {
    const result = shapeDay([task('a', 'review', 25), task('b', 'review', 25)], [], {
      startMinute: 540,
    })
    expect(result.rows.map((row) => row.kind)).toEqual(['block', 'break', 'block', 'break'])
    expect(result.totalMinutes).toBe(25 + 5 + 25 + 5)
  })

  it('gives the long break after the second 90 minute block', () => {
    const result = shapeDay([task('a', 'writing', 90), task('b', 'writing', 90)], [], {
      startMinute: 540,
    })
    expect(result.breaks.map((row) => row.minutes)).toEqual([
      SHORT_BREAK_MINUTES,
      LONG_BREAK_MINUTES,
    ])
  })

  it('caps a long estimate at the preset length', () => {
    const result = shapeDay([task('a', 'writing', 180)], [], {
      startMinute: 540,
      preset: 'standard',
    })
    expect(result.blocks[0]?.minutes).toBe(50)
  })

  it('keeps a block at least the minimum length', () => {
    const result = shapeDay([task('a', 'review', 3)], [], { startMinute: 540 })
    expect(result.blocks[0]?.minutes).toBe(MIN_BLOCK_MINUTES)
  })

  it('suppresses the break prompt for a deep work block only', () => {
    const result = shapeDay([task('a', 'review', 25, true), task('b', 'review', 25)], [], {
      startMinute: 540,
    })
    expect(result.blocks[0]?.deepWork).toBe(true)
    expect(result.breaks[0]?.prompt).toBeUndefined()
    expect(result.breaks[1]?.prompt).toBe(BREAK_PROMPT)
  })

  it('leaves break content to the caller when asked', () => {
    const result = shapeDay([task('a', 'review', 25)], [], { startMinute: 540, breakPrompt: false })
    expect(result.breaks[0]?.prompt).toBeUndefined()
  })

  it('shows an empty day as empty rather than filling it', () => {
    const result = shapeDay([], [], { startMinute: 540 })
    expect(result.rows).toHaveLength(0)
    expect(result.totalMinutes).toBe(0)
  })
})

describe('skipBreak', () => {
  it('records a skipped break and keeps the row', () => {
    const result = shapeDay([task('a', 'review', 25), task('b', 'review', 25)], [], {
      startMinute: 540,
    })
    const skipped = skipBreak(result.rows, 'break-1')
    expect(skipped.skipped).toEqual(['break-1'])
    expect(skipped.rows).toHaveLength(result.rows.length)
    expect(skipped.rows[1]?.skipped).toBe(true)
    expect(skipped.rows[3]?.skipped).toBeUndefined()
  })

  it('records nothing for a block id or an unknown id', () => {
    const result = shapeDay([task('a', 'review', 25)], [], { startMinute: 540 })
    expect(skipBreak(result.rows, 'block-1').skipped).toEqual([])
    expect(skipBreak(result.rows, 'break-9').skipped).toEqual([])
  })
})

describe('extensionOffer', () => {
  it('offers ten minutes once a block is ten percent over', () => {
    expect(
      extensionOffer({ plannedMinutes: 25, elapsedMinutes: 26, alreadyExtended: false }).offer,
    ).toBe(false)
    const offer = extensionOffer({ plannedMinutes: 25, elapsedMinutes: 28, alreadyExtended: false })
    expect(offer.offer).toBe(true)
    expect(offer.minutes).toBe(EXTENSION_MINUTES)
  })

  it('does not offer again after the block was extended', () => {
    expect(
      extensionOffer({ plannedMinutes: 25, elapsedMinutes: 40, alreadyExtended: true }).offer,
    ).toBe(false)
  })

  it('ends the block ten minutes later when the extension was taken', () => {
    expect(blockEndMinute(540, 25, false)).toBe(565)
    expect(blockEndMinute(540, 25, true)).toBe(575)
  })
})
