/**
 * A key held in a hardware token (spec 27.86, ENC-850..859).
 *
 * The token holds a wrapping key it never exports, and the vault key is wrapped
 * to it per device. The token is asked for one operation, an unwrap behind a
 * gesture, and the vault never asks it to sign anything else.
 */

export const TOKEN_LIMITS = [
  'cannotProtectAPersonWhoLeavesTheTokenInAMachine',
  'cannotHelpWhenTheTokenAndEveryDeviceWrapAreGone',
  'cannotStopTwoPeopleSharingOneTokenAcrossDevices',
  'cannotMakeAnUnattendedScriptWork',
  'cannotVerifyWhereTheTokenIsKept',
  'cannotTellAWrongPinFromAMissingInterfaceEverywhere',
] as const

export const TOKEN_WRAPS_PER_DEVICE = 2

export function tokenLimits(): readonly string[] {
  return TOKEN_LIMITS
}

/** ENC-850: the vault key is wrapped to the token. */
export function wrappedToTheToken(input: { tokens: number }): {
  privateKeyExportable: false
  unlockNeedsTheToken: true
  keyExistsOnlyInMemory: true
  wrapsHeld: number
  destroyedTokenTakesItsWrap: true
} {
  return {
    privateKeyExportable: false,
    unlockNeedsTheToken: true,
    keyExistsOnlyInMemory: true,
    wrapsHeld: Math.min(input.tokens, TOKEN_WRAPS_PER_DEVICE),
    destroyedTokenTakesItsWrap: true,
  }
}

/** ENC-851: what the token is asked to do. */
export function tokenOperation(input: { gestureGiven: boolean }): {
  operations: readonly string[]
  otherRequestsRefused: true
  needsAGesture: true
  unwraps: boolean
  storesThePin: false
} {
  return {
    operations: ['unwrap'],
    otherRequestsRefused: true,
    needsAGesture: true,
    unwraps: input.gestureGiven,
    storesThePin: false,
  }
}

/** ENC-852: a token that a second device uses. */
export function tokenAcrossDevices(input: { devices: number; oneRemoved: boolean }): {
  oneWrapPerDevice: true
  samePublicKeyForAll: true
  otherDevicesStillUnlock: boolean
  showsTheDeviceCount: true
  aDeviceCanUnwrapAnotherDevicesWrap: false
} {
  return {
    oneWrapPerDevice: true,
    samePublicKeyForAll: true,
    otherDevicesStillUnlock: input.oneRemoved && input.devices > 1,
    showsTheDeviceCount: true,
    aDeviceCanUnwrapAnotherDevicesWrap: false,
  }
}

/** ENC-853: a token that requires a PIN. */
export function tokenPin(input: { pinCorrect: boolean }): {
  countsTowardTheVaultsFailureCount: false
  showsTheTokenRefused: boolean
  tokenLockIsTheLimit: true
  offersTheRecoveryPath: boolean
} {
  return {
    countsTowardTheVaultsFailureCount: false,
    showsTheTokenRefused: !input.pinCorrect,
    tokenLockIsTheLimit: true,
    offersTheRecoveryPath: !input.pinCorrect,
  }
}

/** ENC-854: a token shared by two people. */
export function tokenSharedByTwoAccounts(input: {
  sameDevice: boolean
  alreadyEnrolled: boolean
}): {
  refused: boolean
  namesTheOtherWorkspace: boolean
  namesTheOtherAddress: false
  aGlobalTokenRegistryExists: false
  detectedAcrossDevices: boolean
} {
  const refused = input.sameDevice && input.alreadyEnrolled
  return {
    refused,
    namesTheOtherWorkspace: refused,
    namesTheOtherAddress: false,
    aGlobalTokenRegistryExists: false,
    detectedAcrossDevices: false,
  }
}

/** ENC-855: a token that is lost. */
export function lostToken(input: { otherTokens: number }): {
  deletesItsWraps: true
  changesTheVaultKey: false
  otherTokenStillUnlocks: boolean
  tellsThePersonOnce: true
  rotationOffered: false
} {
  return {
    deletesItsWraps: true,
    changesTheVaultKey: false,
    otherTokenStillUnlocks: input.otherTokens > 0,
    tellsThePersonOnce: true,
    rotationOffered: false,
  }
}

/** ENC-856: a token with a backup. */
export function backupToken(input: { primaryPresent: boolean }): {
  offeredInTheSameFlow: true
  independentWrap: true
  rolesCanBeSwapped: true
  unlocks: boolean
  checksWhereTheyAreKept: false
} {
  return {
    offeredInTheSameFlow: true,
    independentWrap: true,
    rolesCanBeSwapped: true,
    unlocks: !input.primaryPresent,
    checksWhereTheyAreKept: false,
  }
}

/** ENC-857: a token on a device that cannot reach it. */
export function tokenInterfaceMissing(input: { interfacePresent: boolean }): {
  offersATokenUnlock: boolean
  opensAPrompt: boolean
  checksAtUnlockTime: true
  fallsBackToPassword: boolean
  recordedLocally: boolean
} {
  return {
    offersATokenUnlock: input.interfacePresent,
    opensAPrompt: input.interfacePresent,
    checksAtUnlockTime: true,
    fallsBackToPassword: !input.interfacePresent,
    recordedLocally: !input.interfacePresent,
  }
}

/** ENC-858: a token that is used by a script. */
export function tokenUsedByAScript(): {
  worksUnattended: false
  offersAGestureFreeMode: false
  pointsAtTheServiceIdentity: true
  aGestureIsThePoint: true
} {
  return {
    worksUnattended: false,
    offersAGestureFreeMode: false,
    pointsAtTheServiceIdentity: true,
    aGestureIsThePoint: true,
  }
}
