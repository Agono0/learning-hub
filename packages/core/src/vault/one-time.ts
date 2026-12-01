/**
 * A secret that burns after one reading (spec 27.99, ENC-980..989).
 *
 * The first open deletes the value on the server and then shows it, so a crash
 * between the two never leaves a readable item. A one time secret is deleted by
 * the read, not by the reading, and a copy taken during the read survives.
 */

export const ONE_TIME_LIMITS = [
  'cannotStopACopyAScreenshotOrAPhotograph',
  'cannotReachACopyOnAnUnsyncedDevice',
  'cannotGuaranteeTheFirstOpenerIsTheIntendedPerson',
  'cannotSurviveAFailedRead',
  'cannotServeTwoRecipients',
  'cannotBeShownTwice',
] as const

export const ONE_TIME_LINK_HOURS = 24
export const ONE_TIME_EXPIRY_DAYS = 7
export const ONE_TIME_CONFIRM_PRESSES = 1

export function oneTimeLimits(): readonly string[] {
  return ONE_TIME_LIMITS
}

/** ENC-980: the first open deletes the value before it is shown. */
export function oneTimeItem(input: { opens: number }): {
  flagInTheEncryptedHeader: true
  tombstoneWrittenWithTheRead: true
  deleteBeforeShow: true
  opensLeft: number
  editableAfterCreation: false
  creatorSeesTheOpen: boolean
} {
  const consumed = input.opens > 0
  return {
    flagInTheEncryptedHeader: true,
    tombstoneWrittenWithTheRead: true,
    deleteBeforeShow: true,
    opensLeft: consumed ? 0 : 1,
    editableAfterCreation: false,
    creatorSeesTheOpen: consumed,
  }
}

/** ENC-980: the second open returns nothing. */
export function secondOpen(input: { opens: number }): {
  returnsAValue: boolean
  showsTheDeletedState: boolean
} {
  const consumed = input.opens > 0
  return { returnsAValue: !consumed, showsTheDeletedState: consumed }
}

/** ENC-981: a one time link with a token that works once. */
export function oneTimeLink(input: { tokenUses: number }): {
  tokenNamesTheItem: false
  expiresInHours: number
  consumedOnce: boolean
  usable: boolean
  needsAnAccount: false
  creatorSeesTheOpenTime: boolean
} {
  const used = input.tokenUses > 0
  return {
    tokenNamesTheItem: false,
    expiresInHours: ONE_TIME_LINK_HOURS,
    consumedOnce: true,
    usable: !used,
    needsAnAccount: false,
    creatorSeesTheOpenTime: used,
  }
}

/** ENC-982: a one time secret that is never opened. */
export function neverOpened(input: { daysSinceCreation: number }): {
  expiryDays: number
  deletedAtExpiry: boolean
  creatorToldOnce: boolean
  earlyDeleteAllowed: true
  expiryShownToTheCreatorOnly: true
} {
  const expired = input.daysSinceCreation >= ONE_TIME_EXPIRY_DAYS
  return {
    expiryDays: ONE_TIME_EXPIRY_DAYS,
    deletedAtExpiry: expired,
    creatorToldOnce: expired,
    earlyDeleteAllowed: true,
    expiryShownToTheCreatorOnly: true,
  }
}

/** ENC-983: a device that was offline during the read. */
export function offlineDevice(): {
  serverCopyGoneFirst: true
  dropsTheValueAtTheNextSync: true
  theLocalCopyNeedsAnUnlock: true
  remoteWipeAttempted: false
  creatorLineNamesTheUnsyncedCopy: true
} {
  return {
    serverCopyGoneFirst: true,
    dropsTheValueAtTheNextSync: true,
    theLocalCopyNeedsAnUnlock: true,
    remoteWipeAttempted: false,
    creatorLineNamesTheUnsyncedCopy: true,
  }
}

/** ENC-984: a person copies a one time secret. */
export function copyAllowed(input: { copyingTurnedOff: boolean }): {
  lineBeforeTheValue: true
  copyAvailable: boolean
  copyEventRecorded: boolean
  screenshotBlockClaimed: false
} {
  return {
    lineBeforeTheValue: true,
    copyAvailable: !input.copyingTurnedOff,
    copyEventRecorded: !input.copyingTurnedOff,
    screenshotBlockClaimed: false,
  }
}

/** ENC-985: two recipients need two items. */
export function twoRecipients(input: { addresses: number }): {
  accepted: boolean
  refusalNamesTheLine: boolean
  offersTwoItems: boolean
  tokensDiffer: true
  readsAreIndependent: true
} {
  const refused = input.addresses > 1
  return {
    accepted: !refused,
    refusalNamesTheLine: refused,
    offersTwoItems: refused,
    tokensDiffer: true,
    readsAreIndependent: true,
  }
}

/** ENC-986: a read that fails after the delete. */
export function failedRead(input: { deleteHappened: boolean }): {
  valueLost: boolean
  creatorToldOnce: boolean
  newItemIsTheOnlyRemedy: true
  failureRecordedWithTheTime: boolean
} {
  return {
    valueLost: input.deleteHappened,
    creatorToldOnce: input.deleteHappened,
    newItemIsTheOnlyRemedy: true,
    failureRecordedWithTheTime: input.deleteHappened,
  }
}

/** ENC-987: a one time secret inside a workspace folder. */
export function inAWorkspace(input: { intendedReaderNamed: boolean }): {
  grantsGovernTheOpen: true
  theFirstOpenerConsumesIt: true
  theNameStaysAfterTheRead: true
  theIntendedReaderNarrowsIt: boolean
  aSecondPersonFindsItGone: true
} {
  return {
    grantsGovernTheOpen: true,
    theFirstOpenerConsumesIt: true,
    theNameStaysAfterTheRead: true,
    theIntendedReaderNarrowsIt: input.intendedReaderNamed,
    aSecondPersonFindsItGone: true,
  }
}

/** ENC-988: a person who wants to see the value twice. */
export function wantsTwoReads(input: { confirmed: boolean }): {
  confirmPresses: number
  readsWithoutConfirm: false
  peekOffered: false
  namesTheNormalItemPath: true
  readAllowed: boolean
} {
  return {
    confirmPresses: ONE_TIME_CONFIRM_PRESSES,
    readsWithoutConfirm: false,
    peekOffered: false,
    namesTheNormalItemPath: true,
    readAllowed: input.confirmed,
  }
}
