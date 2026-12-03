/** Starting is never a commitment (spec 08 file 27, AMB-2706). */
import { describe, expect, it } from 'vitest'
import { CONFIRM_ABOVE_SECONDS, countersAffected, discardPlan } from '../src/focus/start/discard'

const base = { elapsedSeconds: 30, inRoom: false, lockRunning: false, lockStrict: false }

describe('discarding', () => {
  it('asks nothing below two minutes and confirms above it', () => {
    expect(CONFIRM_ABOVE_SECONDS).toBe(120)
    const early = discardPlan({ ...base, elapsedSeconds: 30 })
    expect(early.allowed && early.confirmationNeeded).toBe(false)
    const late = discardPlan({ ...base, elapsedSeconds: 200 })
    expect(late.allowed && late.confirmationNeeded).toBe(true)
  })

  it('leaves no record, no planner change and no count', () => {
    const plan = discardPlan(base)
    if (!plan.allowed) throw new Error('expected an allowed discard')
    expect(plan.record).toBeNull()
    expect(plan.plannerChange).toBeNull()
    expect(plan.counted).toBe(false)
    expect(countersAffected()).toEqual([])
  })

  it('keeps the notes as unattached notes', () => {
    const plan = discardPlan(base)
    expect(plan.allowed && plan.notes).toBe('unattached')
  })

  it('tells the room only that the person left', () => {
    const plan = discardPlan({ ...base, inRoom: true })
    expect(plan.allowed && plan.roomMessage).toBe('Left the room.')
    const alone = discardPlan(base)
    expect(alone.allowed && alone.roomMessage).toBeNull()
  })
})

describe('a strict focus lock block', () => {
  it('refuses the discard while a strict block runs', () => {
    const plan = discardPlan({ ...base, lockRunning: true, lockStrict: true })
    expect(plan.allowed).toBe(false)
    if (!plan.allowed) expect(plan.reason).toMatch(/strict focus lock/)
  })

  it('allows it when the running block is not strict', () => {
    expect(discardPlan({ ...base, lockRunning: true, lockStrict: false }).allowed).toBe(true)
  })
})
