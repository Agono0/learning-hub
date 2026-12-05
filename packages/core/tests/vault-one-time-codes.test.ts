import { describe, expect, it } from 'vitest'

import {
  BACKUP_CODE_REMINDER_BELOW,
  CLOCK_WARN_SECONDS,
  CODE_LIMITS,
  CODE_STEP_SECONDS,
  addSeed,
  backupCodes,
  clockCheck,
  codeContract,
  codeLimits,
  codeStep,
  lostDeviceSeeds,
  screenReader,
  shareReading,
} from '../src/private-vault/one-time-codes'

const SEC = 1000

describe('a seed is a secret field', () => {
  it('computes a six digit code on the device on a thirty second step', () => {
    expect(CODE_STEP_SECONDS).toBe(30)
    const contract = codeContract()
    expect(contract.stepSeconds).toBe(30)
    expect(contract.digits).toBe(6)
    expect(contract.computedOn).toBe('device')
    expect(contract.seedShownAfterSave).toBe(false)
    expect(contract.logged).toBe(false)
    expect(contract.copiedAutomatically).toBe(false)
  })

  it('gives the counter and the seconds left in the step', () => {
    expect(codeStep({ now: 0 })).toEqual({ counter: 0, secondsLeft: 30, stepSeconds: 30 })
    expect(codeStep({ now: 45 * SEC })).toEqual({ counter: 1, secondsLeft: 15, stepSeconds: 30 })
  })
})

describe('clock errors', () => {
  it('warns past twenty seconds of offset and offers the settings link', () => {
    expect(CLOCK_WARN_SECONDS).toBe(20)
    const off = clockCheck({ online: true, serverNow: 0, deviceNow: 30 * SEC })
    expect(off.checked).toBe(true)
    expect(off.offsetSeconds).toBe(30)
    expect(off.warns).toBe(true)
    expect(off.warning).toEqual({ key: 'vault.code.clockOff', settingsLink: true })
    expect(off.changesClock).toBe(false)
    expect(clockCheck({ online: true, serverNow: 0, deviceNow: 10 * SEC }).warns).toBe(false)
  })

  it('says the clock cannot be checked while offline', () => {
    const offline = clockCheck({ online: false, serverNow: null, deviceNow: 0 })
    expect(offline.checked).toBe(false)
    expect(offline.offlineNotice).toEqual({ key: 'vault.code.clockUnknown' })
    expect(offline.changesClock).toBe(false)
  })
})

describe('adding a seed', () => {
  it('keeps a scan in memory, refuses an invalid seed and shows the first code', () => {
    const scanned = addSeed({ source: 'scan', seedValid: true })
    expect(scanned.accepted).toBe(true)
    expect(scanned.inMemoryOnly).toBe(true)
    expect(scanned.frameKept).toBe(false)
    expect(scanned.showsFirstCodeToConfirm).toBe(true)
    const invalid = addSeed({ source: 'typed', seedValid: false })
    expect(invalid.accepted).toBe(false)
    expect(invalid.invalidRefused).toBe(true)
  })
})

describe('backup codes beside seeds', () => {
  it('reveals one at a time, keeps used codes and reminds below three', () => {
    expect(BACKUP_CODE_REMINDER_BELOW).toBe(3)
    const codes = [
      { value: 'aaaa-1111', used: true },
      { value: 'bbbb-2222', used: false },
      { value: 'cccc-3333', used: false },
    ]
    const view = backupCodes({ codes, revealIndex: 1 })
    expect(view.revealed).toBe('bbbb-2222')
    expect(view.otherValuesInView).toBe(false)
    expect(view.unused).toBe(2)
    expect(view.reminder).toEqual({ key: 'vault.code.makeMoreBackupCodes' })
    expect(view.usedMarkRemoves).toBe(false)
    expect(backupCodes({ codes, revealIndex: 0 }).revealed).toBe('aaaa-1111')
  })
})

describe('sharing a code', () => {
  it('carries no seed and expires with its step', () => {
    const same = shareReading({ now: 10 * SEC, readAt: 20 * SEC })
    expect(same.carriesSeed).toBe(false)
    expect(same.expiresWithStep).toBe(false)
    expect(same.warnsReusableWithinStep).toBe(true)
    expect(shareReading({ now: 40 * SEC, readAt: 20 * SEC }).expiresWithStep).toBe(true)
  })
})

describe('seeds on a lost device', () => {
  it('lists sites without seeds and marks rotation when the device was unlocked', () => {
    const lost = lostDeviceSeeds({ deviceWasUnlocked: true })
    expect(lost.saysRotationMayBeNeeded).toBe(true)
    expect(lost.listsSites).toBe(true)
    expect(lost.listHoldsSeeds).toBe(false)
    expect(lost.marksToRotate).toBe(true)
    expect(lost.rotatesAtSite).toBe(false)
    expect(lostDeviceSeeds({ deviceWasUnlocked: false }).marksToRotate).toBe(false)
  })
})

describe('showing codes to a screen reader', () => {
  it('announces a label until asked, then reads digits and the time left', () => {
    const quiet = screenReader({ asked: false })
    expect(quiet.announcesLabelOnly).toBe(true)
    expect(quiet.codeInTree).toBe(false)
    const asked = screenReader({ asked: true })
    expect(asked.readsDigitByDigit).toBe(true)
    expect(asked.readsTimeLeft).toBe(true)
    expect(asked.codeInTree).toBe(true)
    expect(asked.announcesOnRefresh).toBe(false)
  })
})

describe('what a code seed cannot promise', () => {
  it('states six limits', () => {
    expect(CODE_LIMITS).toHaveLength(6)
    expect(codeLimits()).toEqual([...CODE_LIMITS])
    expect(CODE_LIMITS).toContain('aCodeSeedCannotRotateItselfAtASite')
    expect(CODE_LIMITS).toContain('aCodeSeedCannotFixAWrongClock')
  })
})
