/** Suggesting a block when the day has none (AMB-1803). */
import { describe, expect, it } from 'vitest'
import {
  IGNORES_BEFORE_HIDDEN,
  MIN_PAST_SESSIONS,
  offSwitchScope,
  startsAnything,
  suggest,
  usesOtherUsersData,
} from '../src/focus/plan-handoff/suggestion'

const history = (count: number, task = 'Deep work', hour = 9) =>
  Array.from({ length: count }, () => ({ minutes: 30, task, hour }))

const base = {
  hour: 9,
  dayHasAnyBlock: false,
  enabled: true,
  ignores: 0,
}

describe('AMB-1803 suggestion', () => {
  it('suggests from history at this time of day, with its basis', () => {
    const suggestion = suggest({ ...base, pastSessions: history(6) })
    expect(suggestion?.task).toBe('Deep work')
    expect(suggestion?.minutes).toBe(30)
    expect(suggestion?.basis).toMatch(/6 sessions/)
  })

  it('stays silent below the history floor', () => {
    expect(suggest({ ...base, pastSessions: history(MIN_PAST_SESSIONS - 1) })).toBeNull()
  })

  it('stays silent when the day already has a block', () => {
    expect(suggest({ ...base, pastSessions: history(9), dayHasAnyBlock: true })).toBeNull()
  })

  it('hides after two ignores', () => {
    expect(
      suggest({ ...base, pastSessions: history(9), ignores: IGNORES_BEFORE_HIDDEN }),
    ).toBeNull()
  })

  it('never starts anything and never uses other users data', () => {
    expect(startsAnything()).toBe(false)
    expect(usesOtherUsersData()).toBe(false)
  })

  it('remembers the off switch per user', () => {
    expect(offSwitchScope()).toBe('per-user')
    expect(suggest({ ...base, pastSessions: history(9), enabled: false })).toBeNull()
  })
})
