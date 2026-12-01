/**
 * Printing a key on paper (spec 27.87, ENC-860..869).
 *
 * The print action makes one page with the key in groups, a label and a line
 * saying what it opens. A sheet is a full key on paper, and the count the product
 * records is how many it printed, not how many still exist.
 */

export const PRINTED_SHEET_LIMITS = [
  'cannotStopAPersonPhotographingOrCopyingTheSheet',
  'cannotClearAPrintersSpoolerOrMemory',
  'cannotTellHowManyCopiesStillExist',
  'cannotOpenAnythingWithoutItsAccount',
  'cannotSurviveFireFloodOrAShredder',
  'cannotBeUsedUnattendedByAScript',
] as const

export const SHEET_SUGGEST_DESTROY_AT = 5
export const SHEET_CHECKSUM_RETRIES = 3

export function printedSheetLimits(): readonly string[] {
  return PRINTED_SHEET_LIMITS
}

/** ENC-860: printing makes a sheet with a readable key. */
export function printedSheet(): {
  keyInGroupsOfFour: true
  namesTheVaultAndTheDate: true
  saysWhatItOpens: true
  carriesAnAddress: false
  offersASecondCopy: true
  printedThroughThePlatformDialog: true
} {
  return {
    keyInGroupsOfFour: true,
    namesTheVaultAndTheDate: true,
    saysWhatItOpens: true,
    carriesAnAddress: false,
    offersASecondCopy: true,
    printedThroughThePlatformDialog: true,
  }
}

/** ENC-861: a sheet that survives a printer. */
export function sheetStyle(): {
  monospaced: true
  backgroundFill: false
  lightGreyText: false
  onePage: true
  asksForAReadBack: true
} {
  return {
    monospaced: true,
    backgroundFill: false,
    lightGreyText: false,
    onePage: true,
    asksForAReadBack: true,
  }
}

/** ENC-862: a sheet with a code instead of a typed key. */
export function sheetCode(input: { checksumValid: boolean }): {
  accepted: boolean
  showsTheTypedKeyToo: true
  cameraOnly: true
  uploadsTheImage: false
  theCodeIsTheKey: true
} {
  return {
    accepted: input.checksumValid,
    showsTheTypedKeyToo: true,
    cameraOnly: true,
    uploadsTheImage: false,
    theCodeIsTheKey: true,
  }
}

/** ENC-863: a sheet that someone else finds. */
export function foundSheet(input: { accountMatches: boolean }): {
  opens: boolean
  namesAnAddress: false
  confirmsTheKeyIsValidElsewhere: false
  labelIsChosenByThePerson: true
  warnsAboutStorage: true
} {
  return {
    opens: input.accountMatches,
    namesAnAddress: false,
    confirmsTheKeyIsValidElsewhere: false,
    labelIsChosenByThePerson: true,
    warnsAboutStorage: true,
  }
}

/** ENC-864: a sheet that is printed twice. */
export function printCount(input: { sheetsPrinted: number }): {
  recordsTheTimeAndCount: true
  countShownOnTheKey: true
  recordsWhereItIsKept: false
  suggestsDestroyingSome: boolean
  destroyIsRecorded: false
  countIsALowerBound: true
} {
  return {
    recordsTheTimeAndCount: true,
    countShownOnTheKey: true,
    recordsWhereItIsKept: false,
    suggestsDestroyingSome: input.sheetsPrinted > SHEET_SUGGEST_DESTROY_AT,
    destroyIsRecorded: false,
    countIsALowerBound: true,
  }
}

/** ENC-865: what printing leaves on the device. */
export function whatPrintingLeaves(): {
  writesAFile: false
  clearsItsMemoryAfterTheDialog: true
  reachesThePlatformSpooler: false
  offersToSaveTheSheetAsAFile: false
  tellsThePersonToClearTheQueue: true
} {
  return {
    writesAFile: false,
    clearsItsMemoryAfterTheDialog: true,
    reachesThePlatformSpooler: false,
    offersToSaveTheSheetAsAFile: false,
    tellsThePersonToClearTheQueue: true,
  }
}

/** ENC-866: a sheet for a workspace recovery key. */
export function custodyShareSheet(): {
  printedOnlyByItsCustodian: true
  saysItIsOneOfTwoShares: true
  namesNoOtherCustodian: true
  anAdminCanPrintIt: false
  countedOnTheCustodiansRow: true
} {
  return {
    printedOnlyByItsCustodian: true,
    saysItIsOneOfTwoShares: true,
    namesNoOtherCustodian: true,
    anAdminCanPrintIt: false,
    countedOnTheCustodiansRow: true,
  }
}

/** ENC-867: a sheet that is damaged. */
export function damagedSheet(input: { failedGroups: number }): {
  namesTheFailingGroupByPosition: boolean
  retypeOneGroup: true
  suggestsAnotherPathAtFailures: number
  echoesTheWrongCharacters: false
} {
  return {
    namesTheFailingGroupByPosition: input.failedGroups > 0,
    retypeOneGroup: true,
    suggestsAnotherPathAtFailures: SHEET_CHECKSUM_RETRIES,
    echoesTheWrongCharacters: false,
  }
}

/** ENC-868: a sheet kept in a shared space. */
export function whereItWillBeKept(input: { answer: 'safe' | 'wallet' | 'shared' }): {
  answers: readonly string[]
  warnsOnASharedSpace: boolean
  storesTheAnswer: false
  blocksThePrint: false
} {
  return {
    answers: ['safe', 'wallet', 'shared'],
    warnsOnASharedSpace: input.answer === 'shared',
    storesTheAnswer: false,
    blocksThePrint: false,
  }
}
