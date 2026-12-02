/**
 * A backup code kept beside the key (spec 27.102, ENC-1010..1019).
 *
 * The backup code is the vault key in a compact form, so it is not a weaker secret
 * and not a recovery path that bypasses the key. It is generated only while the
 * vault is unlocked, the product never stores it, and rotation is the only way to
 * make an old code stop working.
 */

export const BACKUP_CODE_LIMITS = [
  'cannotOpenTheVaultWithoutTheVaultItBelongsTo',
  'cannotBeRevokedWithoutARotation',
  'cannotBeMadeWeakerOrShorter',
  'cannotReachACopySomeoneAlreadyTook',
  'cannotBeStoredInsideTheVault',
  'cannotBeReplacedByASupportUnlock',
] as const

export function backupCodeLimits(): readonly string[] {
  return BACKUP_CODE_LIMITS
}

/** ENC-1010: the code is the key in a compact form with a checksum. */
export function backupCode(input: { unlocked: boolean }): {
  isTheKey: true
  hasAChecksum: true
  sameGroupingAsThePrintedSheet: true
  generatedWhileLocked: false
  storedByTheProduct: false
  generated: boolean
} {
  return {
    isTheKey: true,
    hasAChecksum: true,
    sameGroupingAsThePrintedSheet: true,
    generatedWhileLocked: false,
    storedByTheProduct: false,
    generated: input.unlocked,
  }
}

/** ENC-1011: the code sheet is the key sheet with its own label. */
export function codeSheet(input: { printed: boolean }): {
  namesTheVaultAndTheDate: true
  carriesAnAddress: false
  printCountRecorded: boolean
  offersToSaveAFile: false
  saysTheCodeIsTheKey: true
} {
  return {
    namesTheVaultAndTheDate: true,
    carriesAnAddress: false,
    printCountRecorded: input.printed,
    offersToSaveAFile: false,
    saysTheCodeIsTheKey: true,
  }
}

/** ENC-1012: a typed code is checked for its checksum before any request. */
export function typedCode(input: { checksumOk: boolean }): {
  refusedLocally: boolean
  networkCallMade: boolean
  namesTheFailingGroup: boolean
  recordsTheCodePath: boolean
} {
  return {
    refusedLocally: !input.checksumOk,
    networkCallMade: input.checksumOk,
    namesTheFailingGroup: !input.checksumOk,
    recordsTheCodePath: input.checksumOk,
  }
}

/** ENC-1013: a shared code is a shared key, and rotation is the remedy. */
export function sharedCode(input: { rotated: boolean }): {
  rotationIsTheRemedy: true
  rotationInvalidatesOldCodes: boolean
  rotationNeedsTheCurrentKey: true
  reachesACopySomeoneTook: false
  stillOpen: boolean
} {
  return {
    rotationIsTheRemedy: true,
    rotationInvalidatesOldCodes: input.rotated,
    rotationNeedsTheCurrentKey: true,
    reachesACopySomeoneTook: false,
    stillOpen: !input.rotated,
  }
}

/** ENC-1014: a code on a lost device is a lost key, with no remote wipe. */
export function lostDevice(): {
  remoteWipeOffered: false
  removingTheDeviceStopsItsSync: true
  remedyIsARotation: true
  showsTheLastSeenTime: true
} {
  return {
    remoteWipeOffered: false,
    removingTheDeviceStopsItsSync: true,
    remedyIsARotation: true,
    showsTheLastSeenTime: true,
  }
}

/** ENC-1015: a successful unlock from a new country sends one line. */
export function newCountryLine(input: {
  country: string
  lastCountry: string | null
  on: boolean
}): {
  lineSent: boolean
  repeatSendsNothing: boolean
  namesTheCountryAndTheTime: true
  namesAnAddress: false
  blocksTheUnlock: false
  regionIsCoarse: true
} {
  const isNew = input.lastCountry !== input.country
  return {
    lineSent: isNew && input.on,
    repeatSendsNothing: !isNew,
    namesTheCountryAndTheTime: true,
    namesAnAddress: false,
    blocksTheUnlock: false,
    regionIsCoarse: true,
  }
}

/** ENC-1016: the vault's own key is refused as an item value. */
export function ownKeyRefused(input: { value: string; vaultKey: string }): {
  refused: boolean
  exactMatchOnly: true
  namesTheReason: boolean
  offersThePrintSheet: boolean
  catchesAKeyWithOneCharacterChanged: false
} {
  const same = input.value.length > 0 && input.value === input.vaultKey
  return {
    refused: same,
    exactMatchOnly: true,
    namesTheReason: same,
    offersThePrintSheet: same,
    catchesAKeyWithOneCharacterChanged: false,
  }
}

/** ENC-1017: a regenerated code is a formatting action, not a security action. */
export function regeneratedCode(input: { regenerated: boolean }): {
  isANewKey: false
  oldCodeStillOpens: true
  saysSoInOneLine: boolean
  recordsTheGeneration: boolean
  countsGeneratedCodes: false
} {
  return {
    isANewKey: false,
    oldCodeStillOpens: true,
    saysSoInOneLine: input.regenerated,
    recordsTheGeneration: input.regenerated,
    countsGeneratedCodes: false,
  }
}

/** ENC-1018: a person with no key and no code has no path, and no form appears. */
export function noKeyNoCode(): {
  namesTheTwoThingsThatWouldHaveWorked: true
  offersAForm: false
  supportCanHelp: false
  showsTheItemList: true
  usesErrorStyling: false
} {
  return {
    namesTheTwoThingsThatWouldHaveWorked: true,
    offersAForm: false,
    supportCanHelp: false,
    showsTheItemList: true,
    usesErrorStyling: false,
  }
}
