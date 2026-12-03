/**
 * A passkey instead of a password (spec 27.73, ENC-720..729).
 *
 * A passkey wraps the vault key with a secret the authenticator holds, so the
 * unlock needs a gesture and not a password typed from memory. The server sees a
 * signature. These functions take the state as input and return the decision; no
 * credential or key material passes through them.
 */

export const PASSKEY_LIMITS = [
  'cannotRecoverWithoutTheAuthenticatorAndTheRecoveryKey',
  'cannotProveThePersonIsTheOwnerOnlyThatTheDevicePassedAGesture',
  'cannotKeepAWrappedCopyOffTheServerWithoutALargeBlob',
  'cannotVerifyWhereASyncedCredentialLives',
  'cannotSatisfyAPolicyThatNeedsUserVerificationWhenTheCredentialReportsNone',
  'cannotStopAPasskeyBeingAddedToASharedDevice',
] as const

export const STALE_CREDENTIAL_DAYS = 90

export function passkeyLimits(): readonly string[] {
  return PASSKEY_LIMITS
}

/** ENC-720: a passkey opens the wrapped key without a password. */
export function passkeyUnlock(input: { credentialVaultId: string; vaultId: string }): {
  asksForAPassword: false
  unwrapsLocally: true
  serverSeesASignatureAndNotTheKey: true
  credentialMatchesTheVault: boolean
  storedWithTheCredentialId: true
  followsTheSessionRules: true
  losingTheAuthenticatorLosesThisPath: true
} {
  return {
    asksForAPassword: false,
    unwrapsLocally: true,
    serverSeesASignatureAndNotTheKey: true,
    credentialMatchesTheVault: input.credentialVaultId === input.vaultId,
    storedWithTheCredentialId: true,
    followsTheSessionRules: true,
    losingTheAuthenticatorLosesThisPath: true,
  }
}

/** ENC-721: how a passkey wraps the vault key. */
export function wrapMethod(input: { largeBlobAvailable: boolean }): {
  method: 'large-blob' | 'derived'
  serverHoldsAWrappedCopy: boolean
  recordsTheMethod: true
  derivationCostMatchesThePasswordPath: boolean
  methodChangeRewrapsAndRemovesTheOldCopy: true
} {
  const blob = input.largeBlobAvailable
  return {
    method: blob ? 'large-blob' : 'derived',
    serverHoldsAWrappedCopy: !blob,
    recordsTheMethod: true,
    derivationCostMatchesThePasswordPath: !blob,
    methodChangeRewrapsAndRemovesTheOldCopy: true,
  }
}

/** ENC-722: a passkey on a device that is not the one that made it. */
export function credentialOnAnotherDevice(input: { synced: boolean; sameDevice: boolean }): {
  offeredHere: boolean
  namesTheDevice: boolean
  dependsOnThePlatformClaim: true
  showsLastUseToTheHour: true
  removingTheLastOneLeavesPasswordAndRecovery: true
} {
  const offered = input.synced || input.sameDevice
  return {
    offeredHere: offered,
    namesTheDevice: !input.synced,
    dependsOnThePlatformClaim: true,
    showsLastUseToTheHour: true,
    removingTheLastOneLeavesPasswordAndRecovery: true,
  }
}

/** ENC-723: a passkey prompt that the person dismisses. */
export function dismissedPrompt(input: {
  outcome: 'dismissed' | 'platform-error' | 'no-authenticator'
}): {
  showsThePasswordField: boolean
  increasesTheFailureCount: false
  showsItsOwnLine: boolean
  hidesThePasskeyButton: boolean
  fallbackOrder: readonly string[]
} {
  return {
    showsThePasswordField: input.outcome !== 'no-authenticator',
    increasesTheFailureCount: false,
    showsItsOwnLine: input.outcome === 'platform-error',
    hidesThePasskeyButton: input.outcome === 'no-authenticator',
    fallbackOrder: ['passkey', 'password', 'recovery-key'],
  }
}

/** ENC-724: adding a passkey to a vault that has one. */
export function addPasskey(input: {
  vaultUnlocked: boolean
  freshConfirmation: boolean
  workspaceRequiresPasskey: boolean
}): {
  allowed: boolean
  reEncryptsItems: false
  recordsTheDeviceAndTheTime: true
  removesWithTheSameConfirmation: true
  promptsAMemberWithoutOne: boolean
} {
  return {
    allowed: input.vaultUnlocked && input.freshConfirmation,
    reEncryptsItems: false,
    recordsTheDeviceAndTheTime: true,
    removesWithTheSameConfirmation: true,
    promptsAMemberWithoutOne: input.workspaceRequiresPasskey,
  }
}

/** ENC-725: a passkey on a lost device. */
export function lostDeviceRemoval(input: { lastUsedDaysAgo: number }): {
  marksTheCredentialStale: boolean
  deletesTheWrappedKey: true
  refusesTheCredentialEvenIfTheAuthenticatorKeepsIt: true
  changesTheVaultKey: false
  keepsPasswordAndRecoveryRoutes: true
  staleAfterDays: number
} {
  return {
    marksTheCredentialStale: input.lastUsedDaysAgo >= STALE_CREDENTIAL_DAYS,
    deletesTheWrappedKey: true,
    refusesTheCredentialEvenIfTheAuthenticatorKeepsIt: true,
    changesTheVaultKey: false,
    keepsPasswordAndRecoveryRoutes: true,
    staleAfterDays: STALE_CREDENTIAL_DAYS,
  }
}

/** ENC-726: a passkey and a second factor at once. */
export function passkeyAndSecondFactor(input: {
  unlockMethod: 'passkey' | 'password'
  userVerification: boolean
  adminRequiresAPasskey: boolean
}): {
  asksForACode: boolean
  satisfiesTheRequirement: boolean
  aCodeSatisfiesAnAdminPasskeyRule: boolean
  namesTheMethodsInThePolicy: true
} {
  const passkey = input.unlockMethod === 'passkey'
  return {
    asksForACode: !passkey,
    satisfiesTheRequirement: passkey && input.userVerification,
    aCodeSatisfiesAnAdminPasskeyRule: false,
    namesTheMethodsInThePolicy: true,
  }
}

/** ENC-727: a passkey that the platform stops supporting. */
export function unsupportedCredential(input: { platformCallFailed: boolean }): {
  markedUnsupported: boolean
  offersANewPasskey: boolean
  keepsTheWrappedKeyForDays: number
  blocksThePasswordRoute: false
  theMarkIsABestGuess: true
} {
  return {
    markedUnsupported: input.platformCallFailed,
    offersANewPasskey: input.platformCallFailed,
    keepsTheWrappedKeyForDays: STALE_CREDENTIAL_DAYS,
    blocksThePasswordRoute: false,
    theMarkIsABestGuess: true,
  }
}

/** ENC-728: a passkey created for the wrong vault. */
export function wrongVault(input: { credentialVaultId: string; vaultId: string }): {
  refusedBeforeAnyUnwrap: boolean
  namesTheOtherVault: false
  offersThePasswordRoute: true
  countsAsAFailure: false
  pickerShownWithSeveralVaults: true
} {
  const mismatch = input.credentialVaultId !== input.vaultId
  return {
    refusedBeforeAnyUnwrap: mismatch,
    namesTheOtherVault: false,
    offersThePasswordRoute: true,
    countsAsAFailure: false,
    pickerShownWithSeveralVaults: true,
  }
}
