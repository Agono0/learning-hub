/**
 * An item two people must open (spec 27.97, ENC-960..969).
 *
 * The item key is split two of two, each part wrapped for one holder, and the parts
 * meet on one device inside a five minute session. There is no override, and a
 * lost part needs a replacement that both remaining parties agree to.
 */

export const DUAL_CONTROL_LIMITS = [
  'cannotStopOnePersonHoldingBothParts',
  'cannotStopAHolderPhotographingOrRetypingAValue',
  'cannotRecoverAnItemWhosePartIsLostWithoutAReplacement',
  'cannotQueueAPartForAHolderWhoIsOffline',
  'cannotOpenTheReplacementOrDeletePathsInAnArchivedWorkspace',
  'cannotTellThatTwoHoldersAreTheSamePerson',
] as const

export const DUAL_CONTROL_PARTS = 2
export const DUAL_SESSION_MINUTES = 5
export const DUAL_CODE_ATTEMPTS = 3

export function dualControlLimits(): readonly string[] {
  return DUAL_CONTROL_LIMITS
}

/** ENC-960: an item key is split between two holders. */
export function splitBetweenHolders(input: { holders: number; samePersonTwice: boolean }): {
  accepted: boolean
  parts: number
  onePartOpens: false
  namesTheHolders: true
  aThirdPartExists: false
} {
  return {
    accepted: input.holders === DUAL_CONTROL_PARTS && !input.samePersonTwice,
    parts: DUAL_CONTROL_PARTS,
    onePartOpens: false,
    namesTheHolders: true,
    aThirdPartExists: false,
  }
}

/** ENC-961: how the two parts meet. */
export function session(input: { codeAttempts: number; minutesElapsed: number }): {
  partsMeetOnTheServer: false
  partsMeetOnOneDevice: true
  minutes: number
  codeAttempts: number
  codeIsSixDigits: true
  sessionEndsAfterAttempts: boolean
  expired: boolean
} {
  return {
    partsMeetOnTheServer: false,
    partsMeetOnOneDevice: true,
    minutes: DUAL_SESSION_MINUTES,
    codeAttempts: DUAL_CODE_ATTEMPTS,
    codeIsSixDigits: true,
    sessionEndsAfterAttempts: input.codeAttempts >= DUAL_CODE_ATTEMPTS,
    expired: input.minutesElapsed >= DUAL_SESSION_MINUTES,
  }
}

/** ENC-962: a holder who is unavailable. */
export function unavailableHolder(input: { available: number }): {
  waits: boolean
  overrideExists: false
  namesTheRecoveryPath: true
  replacementNeedsBothRemainingParties: true
} {
  return {
    waits: input.available < DUAL_CONTROL_PARTS,
    overrideExists: false,
    namesTheRecoveryPath: true,
    replacementNeedsBothRemainingParties: true,
  }
}

/** ENC-963: a dual control item that a holder leaves. */
export function holderLeaves(): {
  deletesThePart: true
  unopenableUntilAReplacement: true
  theRemainingPartWorksAlone: false
  tellsTheOtherHolderOnce: true
} {
  return {
    deletesThePart: true,
    unopenableUntilAReplacement: true,
    theRemainingPartWorksAlone: false,
    tellsTheOtherHolderOnce: true,
  }
}

/** ENC-964: a dual control item that is copied. */
export function copyRefused(): {
  refused: true
  namesTheReason: true
  readingOnScreenAllowed: true
  exportOffered: false
} {
  return {
    refused: true,
    namesTheReason: true,
    readingOnScreenAllowed: true,
    exportOffered: false,
  }
}

/** ENC-965: a dual control item in a folder. */
export function inAFolder(input: { folderReader: boolean }): {
  seesTheName: true
  opensTheValue: boolean
  holdersCanBeOutsideTheFolder: true
  movingBetweenFoldersChangesTheHolders: false
} {
  return {
    seesTheName: true,
    opensTheValue: false,
    holdersCanBeOutsideTheFolder: true,
    movingBetweenFoldersChangesTheHolders: false,
  }
}

/** ENC-966: a dual control item whose holders are both offline. */
export function bothOffline(): {
  needsBothAtOnce: true
  saysSoAtCreation: true
  queuesAPartForLater: false
  sessionRestartsOnExpiry: true
} {
  return {
    needsBothAtOnce: true,
    saysSoAtCreation: true,
    queuesAPartForLater: false,
    sessionRestartsOnExpiry: true,
  }
}

/** ENC-967: a dual control item that is deleted. */
export function dualDelete(input: { holderConfirmations: number }): {
  allowed: boolean
  needsBothHolders: true
  trashWindowApplies: true
  aRefusalEndsTheDelete: true
} {
  return {
    allowed: input.holderConfirmations >= DUAL_CONTROL_PARTS,
    needsBothHolders: true,
    trashWindowApplies: true,
    aRefusalEndsTheDelete: true,
  }
}

/** ENC-968: a dual control item in an archived workspace. */
export function archived(input: { action: 'open' | 'replace' | 'delete' }): {
  allowed: boolean
  writesWorkspaceContent: boolean
} {
  const open = input.action === 'open'
  return {
    allowed: open,
    writesWorkspaceContent: !open,
  }
}
