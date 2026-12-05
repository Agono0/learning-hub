/** Starting from a planner block (spec 08 file 27, AMB-2702). */
import { describe, expect, it } from 'vitest'
import {
  blockOutcome,
  halfReached,
  outsideWindow,
  prefillFromBlock,
  shouldWarn,
  subjectAfterDelete,
} from '../src/focus/start/planner-handoff'

const block = {
  id: 'b1',
  subject: 'Read chapter 4',
  plannedMinutes: 30,
  window: { start: '2026-12-02T09:00', end: '2026-12-02T09:30' },
  state: 'planned' as const,
}

describe('prefill', () => {
  it('carries the subject and the length', () => {
    expect(prefillFromBlock(block)).toEqual({ plannedMinutes: 30, taskLabel: 'Read chapter 4' })
  })

  it('carries only the length when the block has no subject', () => {
    expect(prefillFromBlock({ ...block, subject: null })).toEqual({ plannedMinutes: 30 })
  })
})

describe('the block outcome', () => {
  it('is done only at half the planned length', () => {
    expect(halfReached(899, 30)).toBe(false)
    expect(halfReached(900, 30)).toBe(true)
    expect(blockOutcome(1200, 30)).toEqual({ state: 'done', actualSeconds: 1200 })
  })

  it('leaves the block started when the session ended early, with the real time', () => {
    expect(blockOutcome(300, 30)).toEqual({ state: 'started', actualSeconds: 300 })
  })
})

describe('the planned window', () => {
  it('warns once when starting outside the window', () => {
    expect(outsideWindow('2026-12-02T08:40', block)).toBe(true)
    expect(shouldWarn('2026-12-02T08:40', block, false)).toBe(true)
    expect(shouldWarn('2026-12-02T08:40', block, true)).toBe(false)
  })

  it('does not warn inside the window or when the block has none', () => {
    expect(outsideWindow('2026-12-02T09:10', block)).toBe(false)
    expect(outsideWindow('2026-12-02T09:10', { ...block, window: null })).toBe(false)
  })

  it('keeps the subject as text when the block is deleted', () => {
    expect(subjectAfterDelete(block.subject)).toBe('Read chapter 4')
  })
})
