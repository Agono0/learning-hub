import { describe, expect, it } from 'vitest'
import {
  APPROACHING_FRACTION,
  decideNotice,
  dismissWarning,
  hasPressureCopy,
  isBlocked,
  mailRecipients,
  readLimit,
  type LimitReading,
} from '../src/admin/limit-warnings'

const reading = (over: Partial<LimitReading> = {}): LimitReading => ({
  limitKey: 'storage_mb',
  limitLabel: 'Storage',
  used: 0,
  limit: 1000,
  resetsEachPeriod: false,
  ...over,
})

describe('the approaching state (ALW-001)', () => {
  it('crosses the stated fraction and names the limit and both numbers', () => {
    const w = readLimit(reading({ used: Math.ceil(1000 * APPROACHING_FRACTION) }))
    expect(w.state).toBe('approaching')
    expect(w.message).toContain('Storage')
    expect(w.message).toContain('900')
    expect(w.message).toContain('1000')
    expect(w.fraction).toBe(0.9)
  })

  it('clears when usage drops back under', () => {
    expect(readLimit(reading({ used: 100 })).state).toBe('ok')
  })

  it('is at-limit only at the limit, and an uncapped limit never warns', () => {
    expect(readLimit(reading({ used: 1000 })).state).toBe('at-limit')
    expect(readLimit(reading({ used: 10_000, limit: null })).state).toBe('ok')
  })
})

describe('one notice per approach (ALW-002)', () => {
  it('notifies on entering, stays quiet while still approaching, and notifies again after a clear', () => {
    const approaching = readLimit(reading({ used: 950 }))
    const first = decideNotice(approaching, undefined)
    expect(first).toMatchObject({ notify: true, sendMail: true, reason: 'entered-approach' })
    const second = decideNotice(approaching, first.nextLedger)
    expect(second).toMatchObject({ notify: false, reason: 'already-told' })
    const cleared = decideNotice(readLimit(reading({ used: 10 })), second.nextLedger)
    expect(cleared.nextLedger.lastNotifiedState).toBe('ok')
    const again = decideNotice(approaching, cleared.nextLedger)
    expect(again).toMatchObject({ notify: true, reason: 'entered-approach' })
  })

  it('keeps a dismissal for the approach and drops it when the state clears', () => {
    const approaching = readLimit(reading({ used: 950 }))
    const dismissed = dismissWarning(approaching)
    const afterDismiss = decideNotice(approaching, dismissed)
    expect(afterDismiss.notify).toBe(false)
    const cleared = decideNotice(readLimit(reading({ used: 1 })), dismissed)
    expect(cleared.nextLedger.dismissedForApproach).toBe(false)
  })

  it('mails the owner, and the billing contact only for a billing limit', () => {
    const w = readLimit(reading({ used: 950 }))
    expect(
      mailRecipients({
        warning: w,
        ownerEmail: 'o@x.test',
        billingContactEmail: 'b@x.test',
        isBillingLimit: false,
      }),
    ).toEqual(['o@x.test'])
    expect(
      mailRecipients({
        warning: w,
        ownerEmail: 'o@x.test',
        billingContactEmail: 'b@x.test',
        isBillingLimit: true,
      }),
    ).toEqual(['o@x.test', 'b@x.test'])
    expect(
      mailRecipients({
        warning: readLimit(reading({ used: 1 })),
        ownerEmail: 'o@x.test',
        billingContactEmail: null,
        isBillingLimit: true,
      }),
    ).toEqual([])
  })
})

describe('the warning has no teeth and no pressure (ALW-003)', () => {
  it('blocks nothing while approaching and blocks only at the limit', () => {
    expect(isBlocked(readLimit(reading({ used: 950 })))).toBe(false)
    expect(isBlocked(readLimit(reading({ used: 1000 })))).toBe(true)
  })

  it('uses no pressure words in any state', () => {
    for (const used of [0, 900, 999, 1000]) {
      expect(hasPressureCopy(readLimit(reading({ used })).message)).toBe(false)
    }
    expect(hasPressureCopy('Only 3 left, act now')).toBe(true)
  })

  it('offers the ways forward, and no wait-for-reset where the limit does not reset', () => {
    expect(readLimit(reading({ used: 950 })).waysForward).toEqual(['upgrade', 'reduce'])
    expect(readLimit(reading({ used: 950, resetsEachPeriod: true })).waysForward).toEqual([
      'upgrade',
      'reduce',
      'wait-for-reset',
    ])
  })
})
