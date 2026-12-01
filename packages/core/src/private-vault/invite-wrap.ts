/**
 * A key made for someone who has not signed in (spec 27.81, ENC-800..809).
 *
 * An invite carries no key. It holds a pending wrap record, and the wrap is made
 * only after the invitee signs in and publishes a public key. Nothing usable
 * exists on the server before then.
 */

export const INVITE_WRAP_LIMITS = [
  'cannotDeliverAKeyBeforeThePersonSignsIn',
  'cannotCompleteWhileNoKeyHolderIsOnline',
  'cannotBeRecalledFromADeviceThatAlreadyUnwrapped',
  'cannotTellAMistakenWrapFromAMaliciousOne',
  'cannotKeepOneCompromisedDeviceKeyFromAffectingEveryWorkspace',
  'cannotMakeALargeWorkspaceReadableAtOnce',
] as const

export const INVITE_WRAP_QUEUE_PASS = 1000
export const INVITE_REGISTRATION_RETRIES = 3

export function inviteWrapLimits(): readonly string[] {
  return INVITE_WRAP_LIMITS
}

/** ENC-800: an invite carries a wrapped key, not a key. */
export function inviteRecord(input: { signedIn: boolean }): {
  holdsKeyMaterial: false
  storesAPendingWrap: true
  wrapExists: boolean
  showsTheWaitingLine: boolean
  createsAKeyOnTheServer: false
} {
  return {
    holdsKeyMaterial: false,
    storesAPendingWrap: true,
    wrapExists: input.signedIn,
    showsTheWaitingLine: !input.signedIn,
    createsAKeyOnTheServer: false,
  }
}

/** ENC-801: the first sign in of an invited person. */
export function firstSignIn(input: { wrapExists: boolean }): {
  createsTheKeyPairLocally: true
  publishesAProofOfPossession: true
  privateKeyStaysOnTheDevice: true
  opensAnItem: boolean
  readsThePlainPartAtOnce: true
  clearsTheWaitingStateOnTheFirstWrap: boolean
} {
  return {
    createsTheKeyPairLocally: true,
    publishesAProofOfPossession: true,
    privateKeyStaysOnTheDevice: true,
    opensAnItem: input.wrapExists,
    readsThePlainPartAtOnce: true,
    clearsTheWaitingStateOnTheFirstWrap: input.wrapExists,
  }
}

/** ENC-802: an invite accepted on a device that already has a key. */
export function existingDeviceKey(input: { workspaces: number }): {
  reusesTheDeviceKeyPair: true
  keysPerAccount: number
  keysPerWorkspace: number
  wrapNamesTheWorkspace: true
  sharesItemKeysAcrossWorkspaces: false
} {
  return {
    reusesTheDeviceKeyPair: true,
    keysPerAccount: 1,
    keysPerWorkspace: 0,
    wrapNamesTheWorkspace: true,
    sharesItemKeysAcrossWorkspaces: false,
  }
}

/** ENC-803: a wrap that goes to the wrong key. */
export function wrongKeyWrap(input: {
  personMatches: boolean
  workspaceMatches: boolean
  fingerprintMatches: boolean
}): {
  refusedByTheClient: boolean
  reportedAsAWrongKey: boolean
  removesTheWrap: false
  listedForReview: boolean
} {
  const matches = input.personMatches && input.workspaceMatches
  return {
    refusedByTheClient: !matches,
    reportedAsAWrongKey: !input.fingerprintMatches,
    removesTheWrap: false,
    listedForReview: !input.fingerprintMatches,
  }
}

/** ENC-804: an invitee who never signs in. */
export function unacceptedInvite(input: { expired: boolean }): {
  leavesAWrapRecord: false
  createsKeyMaterial: false
  showsAsExpired: boolean
  acceptingNeedsANewInvite: boolean
} {
  return {
    leavesAWrapRecord: false,
    createsKeyMaterial: false,
    showsAsExpired: input.expired,
    acceptingNeedsANewInvite: input.expired,
  }
}

/** ENC-805: withdrawing an invite after the wrap. */
export function withdrawnInvite(input: { itemKeyRotated: boolean }): {
  removesTheWrapRows: true
  deniesTheNextRequest: true
  keepsWhatTheyAlreadyOpened: boolean
  offersRotation: true
  notifiesThePerson: false
  reachesALocalCopy: false
} {
  return {
    removesTheWrapRows: true,
    deniesTheNextRequest: true,
    keepsWhatTheyAlreadyOpened: !input.itemKeyRotated,
    offersRotation: true,
    notifiesThePerson: false,
    reachesALocalCopy: false,
  }
}

/** ENC-806: a wrap made by a person who then leaves. */
export function wrapSurvivesItsMaker(): {
  keepsTheMakerId: true
  invalidatedByTheMakersDeparture: false
  shownAsHistory: true
  removingTheWrapIsAWithdrawal: true
  removalRotatesTheItemKey: false
} {
  return {
    keepsTheMakerId: true,
    invalidatedByTheMakersDeparture: false,
    shownAsHistory: true,
    removingTheWrapIsAWithdrawal: true,
    removalRotatesTheItemKey: false,
  }
}

/** ENC-807: a new member added to many items at once. */
export function wrapQueue(input: { items: number }): {
  oneEntryPerItem: true
  processedInBatches: true
  passLimit: number
  passes: number
  removesAnEntryWhenItsWrapExists: true
  showsTheWaitingCount: true
} {
  return {
    oneEntryPerItem: true,
    processedInBatches: true,
    passLimit: INVITE_WRAP_QUEUE_PASS,
    passes: Math.max(1, Math.ceil(input.items / INVITE_WRAP_QUEUE_PASS)),
    removesAnEntryWhenItsWrapExists: true,
    showsTheWaitingCount: true,
  }
}

/** ENC-808: a key registration that fails. */
export function failedRegistration(input: { failuresInARow: number }): {
  publishesNothing: true
  keepsTheKeyPairLocally: true
  blocksPlainItems: false
  offersARetry: true
  offersSignOutAtFailures: number
  recordsTheResultOnTheDevice: boolean
} {
  return {
    publishesNothing: true,
    keepsTheKeyPairLocally: true,
    blocksPlainItems: false,
    offersARetry: true,
    offersSignOutAtFailures: INVITE_REGISTRATION_RETRIES,
    recordsTheResultOnTheDevice: input.failuresInARow > 0,
  }
}
