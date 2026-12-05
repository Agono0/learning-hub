import { describe, expect, it } from 'vitest'
import {
  PRINTED_SHEET_LIMITS,
  SHEET_CHECKSUM_RETRIES,
  SHEET_SUGGEST_DESTROY_AT,
  custodyShareSheet,
  damagedSheet,
  foundSheet,
  printCount,
  printedSheet,
  printedSheetLimits,
  sheetCode,
  sheetStyle,
  whatPrintingLeaves,
  whereItWillBeKept,
} from '../src/private-vault'

describe('printed sheet limits', () => {
  it('states the six things a sheet cannot promise', () => {
    expect(printedSheetLimits()).toEqual(PRINTED_SHEET_LIMITS)
    expect(PRINTED_SHEET_LIMITS.length).toBe(6)
    expect(SHEET_SUGGEST_DESTROY_AT).toBe(5)
  })
})

describe('printedSheet', () => {
  it('carries no address and says what it opens', () => {
    const sheet = printedSheet()
    expect(sheet.keyInGroupsOfFour).toBe(true)
    expect(sheet.namesTheVaultAndTheDate).toBe(true)
    expect(sheet.saysWhatItOpens).toBe(true)
    expect(sheet.carriesAnAddress).toBe(false)
    expect(sheet.offersASecondCopy).toBe(true)
    expect(sheet.printedThroughThePlatformDialog).toBe(true)
  })
})

describe('sheetStyle', () => {
  it('prints one page with no fill and no light grey text', () => {
    const style = sheetStyle()
    expect(style.monospaced).toBe(true)
    expect(style.backgroundFill).toBe(false)
    expect(style.lightGreyText).toBe(false)
    expect(style.onePage).toBe(true)
    expect(style.asksForAReadBack).toBe(true)
  })
})

describe('sheetCode', () => {
  it('refuses a code with a bad checksum and keeps the typed key', () => {
    expect(sheetCode({ checksumValid: false }).accepted).toBe(false)
    const good = sheetCode({ checksumValid: true })
    expect(good.accepted).toBe(true)
    expect(good.showsTheTypedKeyToo).toBe(true)
    expect(good.cameraOnly).toBe(true)
    expect(good.uploadsTheImage).toBe(false)
    expect(good.theCodeIsTheKey).toBe(true)
  })
})

describe('foundSheet', () => {
  it('opens only against its own account and names no address', () => {
    const wrong = foundSheet({ accountMatches: false })
    expect(wrong.opens).toBe(false)
    expect(wrong.namesAnAddress).toBe(false)
    expect(wrong.confirmsTheKeyIsValidElsewhere).toBe(false)
    expect(wrong.labelIsChosenByThePerson).toBe(true)
    expect(foundSheet({ accountMatches: true }).opens).toBe(true)
  })
})

describe('printCount', () => {
  it('counts the sheets and suggests destroying some past five', () => {
    const few = printCount({ sheetsPrinted: 2 })
    expect(few.suggestsDestroyingSome).toBe(false)
    expect(few.recordsTheTimeAndCount).toBe(true)
    expect(few.recordsWhereItIsKept).toBe(false)
    expect(few.destroyIsRecorded).toBe(false)
    expect(few.countIsALowerBound).toBe(true)
    expect(printCount({ sheetsPrinted: 6 }).suggestsDestroyingSome).toBe(true)
  })
})

describe('whatPrintingLeaves', () => {
  it('writes no file and cannot reach the spooler', () => {
    const left = whatPrintingLeaves()
    expect(left.writesAFile).toBe(false)
    expect(left.clearsItsMemoryAfterTheDialog).toBe(true)
    expect(left.reachesThePlatformSpooler).toBe(false)
    expect(left.offersToSaveTheSheetAsAFile).toBe(false)
    expect(left.tellsThePersonToClearTheQueue).toBe(true)
  })
})

describe('custodyShareSheet', () => {
  it('is printed by its custodian and names no other custodian', () => {
    const share = custodyShareSheet()
    expect(share.printedOnlyByItsCustodian).toBe(true)
    expect(share.saysItIsOneOfTwoShares).toBe(true)
    expect(share.namesNoOtherCustodian).toBe(true)
    expect(share.anAdminCanPrintIt).toBe(false)
    expect(share.countedOnTheCustodiansRow).toBe(true)
  })
})

describe('damagedSheet', () => {
  it('names the failing group by position and echoes no characters', () => {
    const damaged = damagedSheet({ failedGroups: 1 })
    expect(damaged.namesTheFailingGroupByPosition).toBe(true)
    expect(damaged.retypeOneGroup).toBe(true)
    expect(damaged.suggestsAnotherPathAtFailures).toBe(SHEET_CHECKSUM_RETRIES)
    expect(damaged.echoesTheWrongCharacters).toBe(false)
    expect(damagedSheet({ failedGroups: 0 }).namesTheFailingGroupByPosition).toBe(false)
  })
})

describe('whereItWillBeKept', () => {
  it('warns on a shared space and stores no answer', () => {
    const shared = whereItWillBeKept({ answer: 'shared' })
    expect(shared.warnsOnASharedSpace).toBe(true)
    expect(shared.storesTheAnswer).toBe(false)
    expect(shared.blocksThePrint).toBe(false)
    expect(shared.answers).toEqual(['safe', 'wallet', 'shared'])
    expect(whereItWillBeKept({ answer: 'safe' }).warnsOnASharedSpace).toBe(false)
  })
})
