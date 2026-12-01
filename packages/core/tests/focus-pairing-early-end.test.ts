/** When one person ends early (spec 08 file 36, AMB-3403). */
import { describe, expect, it } from 'vitest'
import {
  PROHIBITED_EARLY_END_COPY,
  asksWhy,
  earlyEndCopyViolations,
  earlyEndNotice,
  mentionedOutsidePanel,
  otherPersonDuration,
  remainingSession,
  sharedRecord,
} from '../src/focus/partner/early-end'

describe('the notice', () => {
  it('is one line with no reason', () => {
    expect(earlyEndNotice()).toEqual({ text: 'The pairing ended.', reason: null })
  })

  it('leaves the remaining session untouched', () => {
    expect(remainingSession()).toEqual({ continues: true, breaksKept: true, recordKept: true })
  })
})

describe('what is never said or shown', () => {
  it('never blames the person who ended', () => {
    expect(earlyEndCopyViolations('The pairing ended.')).toEqual([])
    expect(earlyEndCopyViolations('They gave up on you.')).toEqual(['gave up'])
    expect(PROHIBITED_EARLY_END_COPY).toContain('stopped early')
  })

  it('shows no duration, keeps no shared record and never asks why', () => {
    expect(otherPersonDuration()).toBeNull()
    expect(sharedRecord()).toBeNull()
    expect(asksWhy()).toBe(false)
    expect(mentionedOutsidePanel()).toBe(false)
  })
})
