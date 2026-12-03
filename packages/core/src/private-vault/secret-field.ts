/**
 * One field that is more sensitive than the rest (spec 27.62, ENC-610..619).
 *
 * A secret field is encrypted again under its own field key, wrapped only for
 * the people who may reveal it, revealed on an explicit action with a thirty
 * second hide, never indexed, never in a default export, and never visible to a
 * support session. These functions take the field state and access as input.
 */

export const SECRET_FIELD_LIMITS = [
  'cannotProtectAValueAPersonRevealsAndThenCopies',
  'cannotStopAPersonWithTheFieldKeyOnACompromisedDevice',
  'cannotBeRecoveredIfEveryDeviceHoldingTheKeyIsLost',
  'cannotHideTheFieldsExistenceOrLabelFromAReaderOfTheItem',
  'cannotSurviveAWeakDevicesPinBeingGuessed',
  'cannotBeSearched',
] as const

export const FIELD_HIDE_SECONDS = 30
export const FIELD_PEOPLE_CAP = 50
export const FIELD_VERSION_CAP = 20

export function secretFieldLimits(): readonly string[] {
  return SECRET_FIELD_LIMITS
}

/** ENC-610: a second encryption inside the item. */
export function secretField(input: { fieldType: 'password' | 'accountNumber' | 'note' }): {
  encryptedAgainUnderAFieldKey: true
  fieldKeyWrappedForRevealersOnly: true
  showsLabelAndACoarseLengthBand: boolean
  exactCharacterCountShown: false
  appearsInAPreviewOrSnippet: false
  derivedWithAPerFieldSalt: true
  fieldTypes: readonly string[]
} {
  return {
    encryptedAgainUnderAFieldKey: true,
    fieldKeyWrappedForRevealersOnly: true,
    showsLabelAndACoarseLengthBand: input.fieldType !== 'note',
    exactCharacterCountShown: false,
    appearsInAPreviewOrSnippet: false,
    derivedWithAPerFieldSalt: true,
    fieldTypes: ['password', 'accountNumber', 'note'],
  }
}

/** ENC-611: reveal is an action with a record and a hide timer. */
export function revealField(input: { hasTheFieldKey: boolean }): {
  buttonShown: boolean
  valueVisibleSeconds: number
  timerCanBeTurnedOff: false
  recordsPersonItemLabelAndTime: true
  recordHoldsTheValueOrAHash: false
  copyRecordedSeparately: true
  ownerSeesACountAndAdminsSeeNames: true
} {
  return {
    buttonShown: input.hasTheFieldKey,
    valueVisibleSeconds: FIELD_HIDE_SECONDS,
    timerCanBeTurnedOff: false,
    recordsPersonItemLabelAndTime: true,
    recordHoldsTheValueOrAHash: false,
    copyRecordedSeparately: true,
    ownerSeesACountAndAdminsSeeNames: true,
  }
}

/** ENC-612: who may reveal is chosen separately from who may read. */
export function whoMayReveal(input: {
  peopleOnTheField: number
  personAddedToTheItemOnly: boolean
  actorHasEditRights: boolean
}): {
  mayReveal: boolean
  addingNeedsEditRights: true
  additionRecorded: boolean
  newReaderCannotRevealUntilAdded: boolean
  removalRevokesAValueAlreadyRevealed: false
  peopleCap: number
  listShownOnTheFieldDetail: true
} {
  return {
    mayReveal: input.peopleOnTheField > 0 && !input.personAddedToTheItemOnly,
    addingNeedsEditRights: true,
    additionRecorded: input.actorHasEditRights,
    newReaderCannotRevealUntilAdded: input.personAddedToTheItemOnly,
    removalRevokesAValueAlreadyRevealed: false,
    peopleCap: FIELD_PEOPLE_CAP,
    listShownOnTheFieldDetail: true,
  }
}

/** ENC-613: exports leave the field out unless asked twice. */
export function fieldExport(input: {
  includeSecrets: boolean
  secondConfirmation: boolean
  hasTheFieldKey: boolean
}): {
  includesTheValue: boolean
  defaultReplacesTheValueWithALabel: boolean
  needsASecondConfirmation: boolean
  statesTheCountIncluded: boolean
  encryptedToTheRecipient: boolean
  writtenInPlaintext: false
  recordsWhoHowManyAndToWhom: boolean
  optionShownWithoutTheKey: false
} {
  const included = input.includeSecrets && input.secondConfirmation && input.hasTheFieldKey
  return {
    includesTheValue: included,
    defaultReplacesTheValueWithALabel: !input.includeSecrets,
    needsASecondConfirmation: input.includeSecrets,
    statesTheCountIncluded: input.includeSecrets,
    encryptedToTheRecipient: included,
    writtenInPlaintext: false,
    recordsWhoHowManyAndToWhom: included,
    optionShownWithoutTheKey: false,
  }
}

/** ENC-614: never indexed, by field type. */
export function fieldAndSearch(): {
  indexed: false
  excludedByFieldType: true
  searchableByLabelOrTitleOrBody: true
  foundByTheSecretValue: false
  exclusionAppliedOnRebuild: true
} {
  return {
    indexed: false,
    excludedByFieldType: true,
    searchableByLabelOrTitleOrBody: true,
    foundByTheSecretValue: false,
    exclusionAppliedOnRebuild: true,
  }
}

/** ENC-615: a changed value is a new version with a new key. */
export function fieldValueChange(input: { changes: number }): {
  writesANewFieldVersion: true
  keepsTheOldVersionsKey: true
  oldValueStaysRevealableToTheOldList: true
  showsTheVersionCountAndLastChangeDate: true
  showsOldValues: false
  versionCap: number
  oldestKeyDestroyedBeyondTheCap: boolean
} {
  return {
    writesANewFieldVersion: true,
    keepsTheOldVersionsKey: true,
    oldValueStaysRevealableToTheOldList: true,
    showsTheVersionCountAndLastChangeDate: true,
    showsOldValues: false,
    versionCap: FIELD_VERSION_CAP,
    oldestKeyDestroyedBeyondTheCap: input.changes > FIELD_VERSION_CAP,
  }
}

/** ENC-616: on a weak device the field rides the PIN route. */
export function fieldOnWeakDevice(input: { keyStorePresent: boolean }): {
  routeIsTheSameAsTheVaultKey: true
  wrapsInTheKeyStore: boolean
  wrapsWithThePinRoute: boolean
  statesTheProtectionLevelInOneLine: true
  hidesAfterSeconds: number
  writesTheValueToACache: false
  rewrapsWhenAStoreAppears: true
} {
  return {
    routeIsTheSameAsTheVaultKey: true,
    wrapsInTheKeyStore: input.keyStorePresent,
    wrapsWithThePinRoute: !input.keyStorePresent,
    statesTheProtectionLevelInOneLine: true,
    hidesAfterSeconds: FIELD_HIDE_SECONDS,
    writesTheValueToACache: false,
    rewrapsWhenAStoreAppears: true,
  }
}

/** ENC-617: a support session cannot reveal a field. */
export function fieldInSupportSession(): {
  consentScreenSaysSupportCannotSeeIt: true
  wrappedForAnySupportRole: false
  supportSeesThatItExistsAndItsLabel: true
  personCanReadItAloudThemselves: true
  supportTokenCanFetchTheFieldKey: false
  consentAvailableInHelpAfterwards: true
} {
  return {
    consentScreenSaysSupportCannotSeeIt: true,
    wrappedForAnySupportRole: false,
    supportSeesThatItExistsAndItsLabel: true,
    personCanReadItAloudThemselves: true,
    supportTokenCanFetchTheFieldKey: false,
    consentAvailableInHelpAfterwards: true,
  }
}

/** ENC-618: a forgotten field has no recovery, and the owner can re-add. */
export function forgottenField(input: {
  ownerHoldsTheFieldKey: boolean
  devicesHoldingTheKey: number
}): {
  recoverable: boolean
  ownerCanReAddThePerson: boolean
  ownerLearnsTheValue: false
  reAddNeedsTheOwnerToHoldTheKey: true
  unreadableForeverWithoutAnyDevice: boolean
} {
  return {
    recoverable: false,
    ownerCanReAddThePerson: input.ownerHoldsTheFieldKey,
    ownerLearnsTheValue: false,
    reAddNeedsTheOwnerToHoldTheKey: true,
    unreadableForeverWithoutAnyDevice: input.devicesHoldingTheKey === 0,
  }
}
