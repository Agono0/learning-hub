/** Plan changes during a session (AMB-1802). */
import { describe, expect, it } from 'vitest'
import {
  afterBlockDeleted,
  asksToConfirm,
  detectedOnRefresh,
  nextBlockUpdate,
  startsInsertedBlock,
  titleChange,
  whileLocked,
  wrapUpNote,
} from '../src/focus/plan-handoff/plan-changes'

describe('AMB-1802 plan changes', () => {
  it('finds changes on the refresh', () => {
    expect(detectedOnRefresh()).toBe('refresh')
  })

  it('swaps the next block in without animation or sound', () => {
    expect(nextBlockUpdate()).toEqual({ animate: false, sound: false })
  })

  it('follows the plan title but keeps the session task', () => {
    expect(titleChange({ shownTitle: 'Old', sessionTask: 'Work', remoteTitle: 'New' })).toEqual({
      shownTitle: 'New',
      sessionTask: 'Work',
    })
  })

  it('keeps the session running when its block is deleted', () => {
    expect(afterBlockDeleted()).toEqual({ sessionContinues: true, blockLine: null })
  })

  it('never starts an inserted block', () => {
    expect(startsInsertedBlock()).toBe(false)
  })

  it('asks nothing mid session and notes the change at wrap up', () => {
    expect(asksToConfirm()).toBe(false)
    expect(wrapUpNote(true)).toMatch(/plan changed/i)
    expect(wrapUpNote(false)).toBeNull()
  })

  it('holds a change while the screen is locked', () => {
    expect(whileLocked(true)).toBe('held')
    expect(whileLocked(false)).toBe('shown')
  })
})
