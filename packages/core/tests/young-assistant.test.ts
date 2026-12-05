import { describe, expect, it } from 'vitest'
import {
  assistantAllowed,
  filterAssistantText,
  recordAssistantUse,
  savedAnswerVisibleToMembers,
} from '../src/young/assistant'

describe('young members assistant (COL-903)', () => {
  it('is off by default in the mode and needs an owner to turn it on', () => {
    expect(assistantAllowed({ youngMode: true, ownerTurnedOn: false })).toBe(false)
    expect(assistantAllowed({ youngMode: true, ownerTurnedOn: true })).toBe(true)
  })

  it('does not restrict the assistant outside the mode', () => {
    expect(assistantAllowed({ youngMode: false, ownerTurnedOn: false })).toBe(true)
  })

  it('filters unsafe text through the shared content-safety filter', () => {
    expect(filterAssistantText('how do I study fractions').isClean).toBe(true)
    const bad = filterAssistantText('this is a scam')
    expect(bad.isClean).toBe(false)
    expect(bad.clean).not.toContain('scam')
  })

  it('shows a saved answer to members only after editor review', () => {
    expect(savedAnswerVisibleToMembers({ reviewedBy: null })).toBe(false)
    expect(savedAnswerVisibleToMembers({ reviewedBy: 'ed1' })).toBe(true)
  })

  it('counts assistant uses without keeping the request text', () => {
    expect(recordAssistantUse({ count: 2 })).toEqual({ count: 3 })
  })
})
