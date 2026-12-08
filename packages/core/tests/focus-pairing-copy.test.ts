/**
 * The pairing card's words come from the modules that own the rules (F20, AMB-3403 and AMB-3405).
 *
 * `early-end.ts` and `claims.ts` had no reader: the card carried its own copy of the end line and
 * said nothing about what a pairing never promises. This pins the two together - the catalog paints
 * the module's own sentence, and neither sentence breaks a rule the module prohibits - so a card that
 * drifts from the rule fails here rather than in someone's reading of it.
 */
import { describe, expect, it } from 'vitest'
import { earlyEndCopyViolations, earlyEndNotice } from '../src/focus/partner/early-end'
import { pairingCopyViolations, pairingScopeNotice } from '../src/focus/partner/claims'
import { endPairing } from '../src/focus/partner/pairing'
import { en as focPhoneEn } from '../src/i18n/catalogs/lanes/foc-phone'
import { ar as focPhoneAr } from '../src/i18n/catalogs/lanes/foc-phone.ar'

describe('the pairing card says what the rules say', () => {
  it('ends with the one line early-end.ts owns, and the catalog paints it', () => {
    // One spelling: `pairing.ts` asks `early-end.ts` rather than holding a second copy of the line.
    expect(endPairing().notice).toBe(earlyEndNotice().text)
    expect(focPhoneEn['focPhone.pair.ended']).toBe(earlyEndNotice().text)
    expect(focPhoneAr['focPhone.pair.ended']).toBeTruthy()
  })

  it('states what never exists, in claims.ts own sentence', () => {
    expect(focPhoneEn['focPhone.pair.scope']).toBe(pairingScopeNotice())
    expect(focPhoneAr['focPhone.pair.scope']).toBeTruthy()
  })

  it('promises nothing either rule prohibits', () => {
    const painted = [
      'focPhone.pair.hint',
      'focPhone.pair.scope',
      'focPhone.pair.ended',
      'focPhone.pair.invitedBy',
      'focPhone.pair.confirm',
      'focPhone.pair.running',
    ]
    for (const key of painted) {
      expect(pairingCopyViolations(focPhoneEn[key]), `claims ${key}`).toEqual([])
      expect(earlyEndCopyViolations(focPhoneEn[key]), `early end ${key}`).toEqual([])
    }
  })
})
