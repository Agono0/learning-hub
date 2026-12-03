/** What break features never claim (AMB-2506). */
import { describe, expect, it } from 'vitest'
import {
  BREAK_STATEMENT,
  PROHIBITED_CLAIMS,
  blamesUser,
  feedsOtherMetrics,
  statsShape,
  wordingCheck,
} from '../src/focus/breaks/break-statement'

describe('AMB-2506 break statement', () => {
  it('makes no health or productivity claim', () => {
    expect(PROHIBITED_CLAIMS).toContain('improve focus')
    expect(wordingCheck('Breaks improve focus.').clean).toBe(false)
  })

  it('has no guilt wording', () => {
    expect(blamesUser()).toBe(false)
    expect(wordingCheck('You are overdue for a break.').found).toContain('overdue')
    expect(wordingCheck('A five minute break every forty five minutes.').clean).toBe(true)
  })

  it('shows neutral time counts with no score or streak', () => {
    expect(statsShape()).toEqual({ kind: 'time-counts', score: null, streak: null })
  })

  it('says the user sets the rhythm', () => {
    expect(BREAK_STATEMENT).toMatch(/only keeps time/i)
  })

  it('feeds no other metric', () => {
    expect(feedsOtherMetrics()).toBe(false)
  })
})
