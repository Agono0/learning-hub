/** What a pairing never claims (spec 08 file 36, AMB-3405). */
import { describe, expect, it } from 'vitest'
import {
  PROHIBITED_PAIRING_COPY,
  comparesLengths,
  historyEndpoint,
  jointStreak,
  otherHistoryVisible,
  pairingCopyViolations,
  reminderAboutOther,
  sharedGoal,
  weeklySummarySent,
} from '../src/focus/partner/claims'

describe('the copy', () => {
  it('never promises accountability or a better finish', () => {
    expect(pairingCopyViolations('Start together and finish together.')).toEqual([])
    expect(pairingCopyViolations('A partner who keeps you accountable.')).toEqual([
      'keeps you accountable',
    ])
    expect(PROHIBITED_PAIRING_COPY).toContain('more likely to finish')
  })
})

describe('what never exists', () => {
  it('has no shared goal, joint streak or weekly summary', () => {
    expect(sharedGoal()).toBeNull()
    expect(jointStreak()).toBeNull()
    expect(weeklySummarySent()).toBe(false)
  })

  it('shows no history of the other person and sends no reminder about them', () => {
    expect(otherHistoryVisible()).toBe(false)
    expect(reminderAboutOther()).toBe(false)
  })

  it('never compares the two session lengths', () => {
    expect(comparesLengths()).toBe(false)
  })

  it('exposes no history endpoint', () => {
    expect(historyEndpoint()).toBe(false)
  })
})
