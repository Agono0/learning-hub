import { describe, expect, it } from 'vitest'
import {
  KEY_STORAGE_PLACES,
  RECOVERY_STEPS,
  UNLOCK_TRIAGE,
  keyGuidance,
  recoveryScript,
  triage,
} from '../src/support/recovery'

describe('recovery script', () => {
  it('says the contents cannot be recovered and needs a typed confirmation', () => {
    const script = recoveryScript({ typedConfirmation: false })
    expect(script.steps).toEqual(RECOVERY_STEPS)
    expect(script.saysTheContentsCannotBeRecovered).toBe(true)
    expect(script.softensItWithTryAgainLater).toBe(false)
    expect(script.asksForACopyOfTheData).toBe(false)
    expect(script.resetNeedsATypedConfirmation).toBe(true)
    expect(script.resetAllowed).toBe(false)
    expect(script.offersTheBundleAfterwards).toBe(true)
    expect(recoveryScript({ typedConfirmation: true }).resetAllowed).toBe(true)
  })
})

describe('key guidance', () => {
  it('lists the places and never asks for the key itself', () => {
    const guidance = keyGuidance({ rejectedTwice: false })
    expect(guidance.places).toEqual(KEY_STORAGE_PLACES)
    expect(guidance.asksThePersonToReadItAloud).toBe(false)
    expect(guidance.asksForAPasteOrAPhoto).toBe(false)
    expect(guidance.verificationHappensOnThePersonsScreen).toBe(true)
    expect(guidance.nextStepIsANewUnlockMethod).toBe(true)
    expect(guidance.movesToTheRecoveryScript).toBe(false)
  })

  it('moves to the recovery script after two rejections', () => {
    const twice = keyGuidance({ rejectedTwice: true })
    expect(twice.movesToTheRecoveryScript).toBe(true)
    expect(twice.nextStepIsANewUnlockMethod).toBe(false)
  })
})

describe('triage', () => {
  it('gives one path per code', () => {
    for (const code of UNLOCK_TRIAGE) {
      const result = triage({ code })
      expect(result.onePathOnly).toBe(true)
      expect(result.path).not.toBe('unknown_code')
    }
  })

  it('treats locked and quota as not a fault, and says do not reset for a version problem', () => {
    expect(triage({ code: 'locked' }).saysItIsNotAFault).toBe(true)
    expect(triage({ code: 'quota' }).saysItIsNotAFault).toBe(true)
    expect(triage({ code: 'wrong_key' }).saysItIsNotAFault).toBe(false)
    expect(triage({ code: 'unsupported_version' }).saysDoNotReset).toBe(true)
    expect(triage({ code: 'corrupt' }).saysDoNotReset).toBe(false)
    expect(triage({ code: 'nonsense' }).path).toBe('unknown_code')
  })
})
