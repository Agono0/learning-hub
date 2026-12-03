/**
 * A secret pasted into another app (spec 27.90, ENC-890..899).
 *
 * A copy is one copy the product loses sight of. The copy action carries the
 * secret alone, the product clears the clipboard where the platform allows it, and
 * a failed clear is reported rather than counted as a success.
 */

export const PASTE_OUT_LIMITS = [
  'cannotStopAnotherAppReadingTheClipboard',
  'cannotClearAPlatformClipboardHistoryOrASyncedClipboard',
  'cannotReachAPasteIntoAChatAShellHistoryOrADocument',
  'cannotDetectWhereAPasteGoes',
  'cannotPromiseThatTheClearSucceeded',
  'cannotKeepAPlainTextItemCopyProtected',
] as const

export const CLIPBOARD_CLEAR_SECONDS = 60

export function pasteOutLimits(): readonly string[] {
  return PASTE_OUT_LIMITS
}

/** ENC-890: a paste is one copy the product loses sight of. */
export function copySecret(input: { clearSucceeded: boolean }): {
  copiesTheSecretAlone: true
  tellsThePersonOncePerSession: true
  clearAfterSeconds: number
  reportsAFailedClear: boolean
  recordsTheEventWithoutTheValue: true
} {
  return {
    copiesTheSecretAlone: true,
    tellsThePersonOncePerSession: true,
    clearAfterSeconds: CLIPBOARD_CLEAR_SECONDS,
    reportsAFailedClear: !input.clearSucceeded,
    recordsTheEventWithoutTheValue: true,
  }
}

/** ENC-891: a copy that the platform will not let the product clear. */
export function failedClear(): {
  reportedOnce: true
  namesTheRevealAndTypePath: true
  retriesInALoop: false
  appearsInTheItem: true
  copyingCanBeTurnedOff: true
} {
  return {
    reportedOnce: true,
    namesTheRevealAndTypePath: true,
    retriesInALoop: false,
    appearsInTheItem: true,
    copyingCanBeTurnedOff: true,
  }
}

/** ENC-892: a paste into a chat app. */
export function pasteIntoAChat(): {
  warnsInTheItemHelp: true
  blocksThePaste: false
  namesTheVaultSharePath: true
  saysTheMessageCannotBeDeleted: true
  detectsTheDestination: false
} {
  return {
    warnsInTheItemHelp: true,
    blocksThePaste: false,
    namesTheVaultSharePath: true,
    saysTheMessageCannotBeDeleted: true,
    detectsTheDestination: false,
  }
}

/** ENC-893: a paste into a terminal. */
export function pasteIntoATerminal(): {
  saysAShellHistoryCanHoldIt: true
  offersTheRevealPath: true
  runsACommandWithASecret: false
  namesTheShellsOwnSetting: true
} {
  return {
    saysAShellHistoryCanHoldIt: true,
    offersTheRevealPath: true,
    runsACommandWithASecret: false,
    namesTheShellsOwnSetting: true,
  }
}

/** ENC-894: a paste that the product can see. */
export function pasteInsideTheVault(): {
  recordedAsACopy: false
  recordedAsAnEdit: true
  checkedAgainstTheFieldRules: true
  changesTheVersion: true
  canTellInsideFromOutside: true
} {
  return {
    recordedAsACopy: false,
    recordedAsAnEdit: true,
    checkedAgainstTheFieldRules: true,
    changesTheVersion: true,
    canTellInsideFromOutside: true,
  }
}

/** ENC-895: what a paste leaves in the browser. */
export function whatAPasteLeaves(): {
  keepsAPasteHistory: false
  keepsARecentCopiesList: false
  writesTheSecretToBrowserStorage: false
  namesThePlatformsClipboardHistory: true
  copyEventsCanBeCleared: true
} {
  return {
    keepsAPasteHistory: false,
    keepsARecentCopiesList: false,
    writesTheSecretToBrowserStorage: false,
    namesThePlatformsClipboardHistory: true,
    copyEventsCanBeCleared: true,
  }
}

/** ENC-896: a copy on a shared device. */
export function copyOnASharedDevice(input: { sharedSettingOn: boolean }): {
  refused: boolean
  namesTheSetting: boolean
  revealStillWorks: true
  shownOncePerItemOpen: true
  turningItOffNeedsTheKey: true
} {
  return {
    refused: input.sharedSettingOn,
    namesTheSetting: input.sharedSettingOn,
    revealStillWorks: true,
    shownOncePerItemOpen: true,
    turningItOffNeedsTheKey: true,
  }
}

/** ENC-897: a copy of a whole item. */
export function copyWholeItem(input: { hiddenFields: number }): {
  copiesFieldNamesAndValues: true
  includesHiddenFields: boolean
  includesAttachments: false
  saysTheCopyIsPlainText: true
  recordsTheItemNotTheFields: true
} {
  return {
    copiesFieldNamesAndValues: true,
    includesHiddenFields: false,
    includesAttachments: false,
    saysTheCopyIsPlainText: true,
    recordsTheItemNotTheFields: true,
  }
}

/** ENC-898: a copy that fails. */
export function failedCopy(input: { sharedSettingOn: boolean }): {
  showsAFailureLine: boolean
  namesTheRevealPath: boolean
  retriesSilently: false
  recordsAFailedEvent: boolean
} {
  return {
    showsAFailureLine: !input.sharedSettingOn,
    namesTheRevealPath: !input.sharedSettingOn,
    retriesSilently: false,
    recordsAFailedEvent: true,
  }
}
