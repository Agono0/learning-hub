import { describe, expect, it } from 'vitest'
import {
  BACKUP_CODE_LIMITS,
  backupCode,
  backupCodeLimits,
  codeSheet,
  lostDevice,
  newCountryLine,
  noKeyNoCode,
  ownKeyRefused,
  regeneratedCode,
  sharedCode,
  typedCode,
} from '../src/vault'

describe('backup code limits', () => {
  it('states the six things a backup code cannot promise', () => {
    expect(backupCodeLimits()).toEqual(BACKUP_CODE_LIMITS)
    expect(BACKUP_CODE_LIMITS.length).toBe(6)
  })
})

describe('backupCode', () => {
  it('is the key with a checksum and is never stored', () => {
    const code = backupCode({ unlocked: true })
    expect(code.isTheKey).toBe(true)
    expect(code.hasAChecksum).toBe(true)
    expect(code.sameGroupingAsThePrintedSheet).toBe(true)
    expect(code.generatedWhileLocked).toBe(false)
    expect(code.storedByTheProduct).toBe(false)
    expect(code.generated).toBe(true)
    expect(backupCode({ unlocked: false }).generated).toBe(false)
  })
})

describe('codeSheet', () => {
  it('names the vault and the date and carries no address', () => {
    const sheet = codeSheet({ printed: true })
    expect(sheet.namesTheVaultAndTheDate).toBe(true)
    expect(sheet.carriesAnAddress).toBe(false)
    expect(sheet.printCountRecorded).toBe(true)
    expect(sheet.offersToSaveAFile).toBe(false)
    expect(sheet.saysTheCodeIsTheKey).toBe(true)
  })
})

describe('typedCode', () => {
  it('refuses a bad checksum before any request', () => {
    const bad = typedCode({ checksumOk: false })
    expect(bad.refusedLocally).toBe(true)
    expect(bad.networkCallMade).toBe(false)
    expect(bad.namesTheFailingGroup).toBe(true)
    expect(bad.recordsTheCodePath).toBe(false)
    const good = typedCode({ checksumOk: true })
    expect(good.refusedLocally).toBe(false)
    expect(good.networkCallMade).toBe(true)
    expect(good.recordsTheCodePath).toBe(true)
  })
})

describe('sharedCode', () => {
  it('makes rotation the remedy and does not reach a copy', () => {
    const shared = sharedCode({ rotated: false })
    expect(shared.rotationIsTheRemedy).toBe(true)
    expect(shared.rotationInvalidatesOldCodes).toBe(false)
    expect(shared.rotationNeedsTheCurrentKey).toBe(true)
    expect(shared.reachesACopySomeoneTook).toBe(false)
    expect(shared.stillOpen).toBe(true)
    expect(sharedCode({ rotated: true }).stillOpen).toBe(false)
  })
})

describe('lostDevice', () => {
  it('offers no remote wipe and points at rotation', () => {
    const lost = lostDevice()
    expect(lost.remoteWipeOffered).toBe(false)
    expect(lost.removingTheDeviceStopsItsSync).toBe(true)
    expect(lost.remedyIsARotation).toBe(true)
    expect(lost.showsTheLastSeenTime).toBe(true)
  })
})

describe('newCountryLine', () => {
  it('sends one line for a new country and none on a repeat', () => {
    const first = newCountryLine({ country: 'EG', lastCountry: 'DE', on: true })
    expect(first.lineSent).toBe(true)
    expect(first.repeatSendsNothing).toBe(false)
    expect(first.namesAnAddress).toBe(false)
    expect(first.blocksTheUnlock).toBe(false)
    expect(first.regionIsCoarse).toBe(true)
    const repeat = newCountryLine({ country: 'EG', lastCountry: 'EG', on: true })
    expect(repeat.lineSent).toBe(false)
    expect(repeat.repeatSendsNothing).toBe(true)
    expect(newCountryLine({ country: 'EG', lastCountry: 'DE', on: false }).lineSent).toBe(false)
  })
})

describe('ownKeyRefused', () => {
  it('refuses the vault own key and offers the print sheet', () => {
    const refused = ownKeyRefused({ value: 'KEY123', vaultKey: 'KEY123' })
    expect(refused.refused).toBe(true)
    expect(refused.exactMatchOnly).toBe(true)
    expect(refused.namesTheReason).toBe(true)
    expect(refused.offersThePrintSheet).toBe(true)
    expect(refused.catchesAKeyWithOneCharacterChanged).toBe(false)
    expect(ownKeyRefused({ value: 'KEY124', vaultKey: 'KEY123' }).refused).toBe(false)
    expect(ownKeyRefused({ value: '', vaultKey: '' }).refused).toBe(false)
  })
})

describe('regeneratedCode', () => {
  it('is the same key and old codes still open the vault', () => {
    const regenerated = regeneratedCode({ regenerated: true })
    expect(regenerated.isANewKey).toBe(false)
    expect(regenerated.oldCodeStillOpens).toBe(true)
    expect(regenerated.saysSoInOneLine).toBe(true)
    expect(regenerated.recordsTheGeneration).toBe(true)
    expect(regenerated.countsGeneratedCodes).toBe(false)
  })
})

describe('noKeyNoCode', () => {
  it('offers no form and no support path', () => {
    const none = noKeyNoCode()
    expect(none.namesTheTwoThingsThatWouldHaveWorked).toBe(true)
    expect(none.offersAForm).toBe(false)
    expect(none.supportCanHelp).toBe(false)
    expect(none.showsTheItemList).toBe(true)
    expect(none.usesErrorStyling).toBe(false)
  })
})
