/** Starting a session from a plan block (AMB-1801). */
import { describe, expect, it } from 'vitest'
import {
  MIN_PLANNED_MINUTES,
  afterRemoteEdit,
  blockStatusAfterEnd,
  blockStatusAfterStart,
  createsBlockWithoutBlock,
  partialTime,
  prefill,
  secondSessionOnBlock,
} from '../src/focus/plan-handoff/plan-start'

describe('AMB-1801 plan start', () => {
  it('prefills title and duration', () => {
    expect(prefill({ title: 'Deep work', minutes: 45 })).toEqual({
      taskLabel: 'Deep work',
      plannedMinutes: 45,
      notes: [],
    })
  })

  it('floors a very short block at the minimum', () => {
    const start = prefill({ title: 'Check', minutes: 2 })
    expect(start.plannedMinutes).toBe(MIN_PLANNED_MINUTES)
    expect(start.notes).toHaveLength(1)
  })

  it('marks the block in progress, then done only on a normal end', () => {
    expect(blockStatusAfterStart()).toBe('in-progress')
    expect(blockStatusAfterEnd(true)).toBe('done')
    expect(blockStatusAfterEnd(false)).toBe('in-progress')
  })

  it('keeps partial time on an early end', () => {
    expect(partialTime(1234)).toEqual({ partialSeconds: 1234 })
  })

  it('creates no block for a session outside the plan', () => {
    expect(createsBlockWithoutBlock()).toBe(false)
  })

  it('keeps the values on screen and notes a remote change', () => {
    expect(afterRemoteEdit({ shownTitle: 'A', remoteTitle: 'A' }).note).toBeNull()
    const changed = afterRemoteEdit({ shownTitle: 'A', remoteTitle: 'B' })
    expect(changed.usedTitle).toBe('A')
    expect(changed.note).not.toBeNull()
  })

  it('asks once for a second session and keeps one status', () => {
    expect(secondSessionOnBlock(true)).toEqual({ asksOnce: true, statuses: 1 })
    expect(secondSessionOnBlock(false)).toEqual({ asksOnce: false, statuses: 1 })
  })
})
