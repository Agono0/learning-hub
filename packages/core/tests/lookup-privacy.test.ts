import { describe, expect, it } from 'vitest'
import {
  DEFAULT_LOOKUP_PREFS,
  anyOnlineCall,
  planOnlineLookup,
  privacyDisclosure,
} from '../src/reading/lookup-privacy'

describe('lookup privacy (LKP-008)', () => {
  it('is offline by default', () => {
    expect(DEFAULT_LOOKUP_PREFS.onlineEnabled).toBe(false)
    expect(planOnlineLookup(DEFAULT_LOOKUP_PREFS, true)).toEqual({
      kind: 'blocked',
      key: 'l6z.privacy.offline',
    })
  })

  it('needs a tap on a notice even when online is enabled', () => {
    expect(planOnlineLookup({ onlineEnabled: true }, false)).toEqual({
      kind: 'needsConsent',
      noticeKey: 'l6z.privacy.onlineNotice',
    })
  })

  it('never sends the lookup history', () => {
    expect(planOnlineLookup({ onlineEnabled: true }, true)).toEqual({
      kind: 'allowed',
      sendsHistory: false,
    })
    expect(privacyDisclosure().sendsHistory).toBe(false)
  })

  it('makes no online call at all while offline, whatever the consent flag says', () => {
    const plans = [false, true].map((consent) => planOnlineLookup(DEFAULT_LOOKUP_PREFS, consent))
    expect(anyOnlineCall(plans)).toBe(false)
  })

  it('lists the online call on the privacy page', () => {
    expect(privacyDisclosure()).toMatchObject({ onlineCall: true, key: 'l6z.privacy.page' })
  })
})
