/** Session end writing back to the plan (AMB-1804). */
import { describe, expect, it } from 'vitest'
import {
  afterDeletedBlock,
  afterFailure,
  appliedTwice,
  changesBlockTimes,
  writeBack,
  writeBackState,
} from '../src/focus/plan-handoff/write-back'

const write = (over: Partial<Parameters<typeof writeBack>[0]> = {}) =>
  writeBack({
    blockId: 'b1',
    actualSeconds: 1500,
    plannedMinutes: 30,
    editedByHand: false,
    ...over,
  })

describe('AMB-1804 write back', () => {
  it('writes done on a normal end and in progress otherwise', () => {
    expect(writeBackState(true)).toBe('done')
    expect(writeBackState(false)).toBe('in-progress')
  })

  it('keeps planned beside actual', () => {
    expect(write()).toMatchObject({ actualMinutes: 25, plannedMinutes: 30 })
  })

  it('uses one idempotency key per block', () => {
    expect(write().idempotencyKey).toBe(write().idempotencyKey)
    expect(write({ blockId: 'b2' }).idempotencyKey).not.toBe(write().idempotencyKey)
  })

  it('adds nothing when the same key is applied twice', () => {
    expect(appliedTwice(write(), write())).toEqual(write())
  })

  it('keeps a hand edit and notes the merge', () => {
    expect(write({ editedByHand: true }).historyNote).toMatch(/edit/i)
    expect(write().historyNote).toBeNull()
  })

  it('does not recreate a deleted block', () => {
    expect(afterDeletedBlock()).toEqual({ recreated: false, row: 'unassigned' })
  })

  it('never changes the block times', () => {
    expect(changesBlockTimes()).toBe(false)
  })

  it('keeps the record and marks it pending after a failure', () => {
    expect(afterFailure()).toEqual({ recordKept: true, retryOnOpen: true, pendingMark: true })
  })
})
