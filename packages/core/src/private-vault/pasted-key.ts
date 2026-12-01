/**
 * When a person pastes a key (spec 27.68, ENC-670..679).
 *
 * A pasted recovery key is checked for format, then checksum, then account, and
 * it lives in memory only. It is refused over a connection that is not private,
 * on a page whose origin is not the product's, and it never comes back into the
 * field or a log line. These functions take the paste state as input.
 */

export const PASTED_KEY_LIMITS = [
  'provesPossessionOfTheKeyAndNothingAboutThePerson',
  'cannotProtectAKeyTypedOnADeviceRecordingKeystrokes',
  'cannotRecoverAVaultWhoseKeyWasNeverIssued',
  'cannotTellAKeyTypedByItsOwnerFromOneReadOffAPrintedSheet',
  'cannotPreventAPasteIntoAnotherPage',
  'cannotUndoADecryptionThatAlreadyHappened',
] as const

export const PASTE_FAILURES_BEFORE_DELAY = 3
export const PASTE_DELAY_SECONDS = 30

export function pastedKeyLimits(): readonly string[] {
  return PASTED_KEY_LIMITS
}

/** ENC-670: format, then checksum, then use in memory. */
export function pastedKeyCheck(input: {
  formatValid: boolean
  checksumValid: boolean
  failuresInARow: number
}): {
  accepted: boolean
  formatCheckedFirst: true
  checksumCheckedSecond: true
  message: 'format' | 'checksum' | 'ok'
  writtenToStorage: false
  clearedAfterTheOperation: true
  delaySeconds: number
} {
  const message: 'format' | 'checksum' | 'ok' = !input.formatValid
    ? 'format'
    : !input.checksumValid
      ? 'checksum'
      : 'ok'
  return {
    accepted: message === 'ok',
    formatCheckedFirst: true,
    checksumCheckedSecond: true,
    message,
    writtenToStorage: false,
    clearedAfterTheOperation: true,
    delaySeconds: input.failuresInARow >= PASTE_FAILURES_BEFORE_DELAY ? PASTE_DELAY_SECONDS : 0,
  }
}

/** ENC-671: one written form, groups of four. */
export function keyForm(): {
  groupSize: number
  separator: string
  ambiguousCharactersExcluded: true
  fixedLength: true
  acceptsTheShownForm: true
  acceptsTheSameStringWithoutSeparators: true
  acceptsUnevenSeparators: true
  exampleKeyIsNotReal: true
} {
  return {
    groupSize: 4,
    separator: '-',
    ambiguousCharactersExcluded: true,
    fixedLength: true,
    acceptsTheShownForm: true,
    acceptsTheSameStringWithoutSeparators: true,
    acceptsUnevenSeparators: true,
    exampleKeyIsNotReal: true,
  }
}

/** ENC-672: a key in the wrong field is refused without echoing it. */
export function keyInTheWrongField(input: { longerThanAKey: boolean }): {
  refused: boolean
  echoesTheValue: false
  message: 'format' | 'tooLong'
  loggedValue: false
  logKeepsFieldNameAndTime: true
} {
  return {
    refused: true,
    echoesTheValue: false,
    message: input.longerThanAKey ? 'tooLong' : 'format',
    loggedValue: false,
    logKeepsFieldNameAndTime: true,
  }
}

/** ENC-673: no paste over a connection that is not private. */
export function insecurePage(input: { privateConnection: boolean; loopbackAddress: boolean }): {
  pasteFieldShown: boolean
  checkedOnSubmit: true
  loopbackCountsAsPrivate: true
  messageSaysTheConnectionIsNotPrivate: boolean
  readsTheField: boolean
  recordsOriginAndTime: boolean
} {
  const allowed = input.privateConnection || input.loopbackAddress
  return {
    pasteFieldShown: allowed,
    checkedOnSubmit: true,
    loopbackCountsAsPrivate: true,
    messageSaysTheConnectionIsNotPrivate: !allowed,
    readsTheField: allowed,
    recordsOriginAndTime: !allowed,
  }
}

/** ENC-674: a shared device offers no remember option. */
export function sharedDevicePaste(input: { sharedDevice: boolean }): {
  locksOnTabClose: boolean
  offersToRememberTheKey: boolean
  rememberOptionShown: boolean
  derivationCostUnchanged: true
  settingIsPerDeviceAndNotSynced: true
} {
  return {
    locksOnTabClose: input.sharedDevice,
    offersToRememberTheKey: !input.sharedDevice,
    rememberOptionShown: !input.sharedDevice,
    derivationCostUnchanged: true,
    settingIsPerDeviceAndNotSynced: true,
  }
}

/** ENC-675: a key for another account is refused without naming it. */
export function keyForAnotherAccount(input: { keyAccountMatches: boolean }): {
  accepted: boolean
  namesTheOtherAccount: false
  confirmsTheKeyIsValidElsewhere: false
  message: 'accountMismatch' | 'ok'
  countedPerDeviceLikeAnyFailure: true
  fieldClearedOnAccountSwitch: true
} {
  return {
    accepted: input.keyAccountMatches,
    namesTheOtherAccount: false,
    confirmsTheKeyIsValidElsewhere: false,
    message: input.keyAccountMatches ? 'ok' : 'accountMismatch',
    countedPerDeviceLikeAnyFailure: true,
    fieldClearedOnAccountSwitch: true,
  }
}

/** ENC-676: invisible characters are cleaned before checking. */
export function invisibleCharacters(input: {
  zeroWidthPresent: boolean
  ambiguousOutsideTheFold: boolean
}): {
  stripsZeroWidthAndDirectionMarks: true
  foldsLookAlikesWithinTheAlphabet: true
  inventsAKeyFromArbitraryText: false
  showsOneCleanupLine: boolean
  accepted: boolean
  message: 'format' | 'ok'
  rewritesWhatThePersonTyped: false
} {
  const accepted = !input.ambiguousOutsideTheFold
  return {
    stripsZeroWidthAndDirectionMarks: true,
    foldsLookAlikesWithinTheAlphabet: true,
    inventsAKeyFromArbitraryText: false,
    showsOneCleanupLine: input.zeroWidthPresent,
    accepted,
    message: accepted ? 'ok' : 'format',
    rewritesWhatThePersonTyped: false,
  }
}

/** ENC-677: a paste from a password manager works and is never saved back. */
export function pasteFromAPasswordManager(): {
  autocompleteSavingTurnedOff: true
  asksTheBrowserToStoreTheKey: false
  readsTheClipboardOnItsOwn: false
  marksTheFieldAsACredentialToSave: false
  offersAKeyFileDownloadInstead: true
  detectsAPasswordManager: false
} {
  return {
    autocompleteSavingTurnedOff: true,
    asksTheBrowserToStoreTheKey: false,
    readsTheClipboardOnItsOwn: false,
    marksTheFieldAsACredentialToSave: false,
    offersAKeyFileDownloadInstead: true,
    detectsAPasswordManager: false,
  }
}

/** ENC-678: the screen shows the origin it is served from. */
export function originLine(input: { servedFromTheProductsOrigin: boolean }): {
  showsTheFullOrigin: true
  readFromThePageNotAStoredString: true
  warningColourWhenNotTheProductsOrigin: boolean
  refusesThePaste: boolean
  equalsTheServingOrigin: true
} {
  return {
    showsTheFullOrigin: true,
    readFromThePageNotAStoredString: true,
    warningColourWhenNotTheProductsOrigin: !input.servedFromTheProductsOrigin,
    refusesThePaste: !input.servedFromTheProductsOrigin,
    equalsTheServingOrigin: true,
  }
}
