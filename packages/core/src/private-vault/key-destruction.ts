/**
 * Destroying a key on purpose (spec 27.59, ENC-580..589).
 *
 * A tombstone deletes every wrapping of an item key and leaves the ciphertext
 * for the deletion job, so the removal is safe to interrupt. It is permanent,
 * it waits for devices to acknowledge, and it never claims the data is gone
 * before the ciphertext is removed. These functions take the routes, device
 * acknowledgements and versions as input and state what happens.
 */

export const KEY_DESTRUCTION_LIMITS = [
  'cannotReachCiphertextOnADeviceThatNeverConnectsAgain',
  'cannotEraseACopyAReaderMadeWhileTheContentWasReadable',
  'cannotProveNoCopyOfTheKeyExists',
  'cannotRecoverTheContentAfterwards',
  'cannotRemoveTheCiphertextBeforeTheDeletionJobRuns',
  'cannotMakeALegalHoldCompatibleWithItself',
] as const

export const DESTRUCTION_ACK_WAIT_DAYS = 7

export function keyDestructionLimits(): readonly string[] {
  return KEY_DESTRUCTION_LIMITS
}

/** ENC-580: the tombstone, and the ciphertext that outlives it briefly. */
export function destructionScope(input: { devicesHoldingTheKeyInMemory: number }): {
  deletesEveryWrapping: true
  tombstoneNotASilentGap: true
  ciphertextStaysUntilTheDeletionJob: true
  devicesLoseTheKeyOnTheirNextLock: boolean
  tombstoneRecordsTimeAndActor: true
  recordsAContentHash: false
  failureReason: string
  reversible: false
} {
  return {
    deletesEveryWrapping: true,
    tombstoneNotASilentGap: true,
    ciphertextStaysUntilTheDeletionJob: true,
    devicesLoseTheKeyOnTheirNextLock: input.devicesHoldingTheKeyInMemory > 0,
    tombstoneRecordsTimeAndActor: true,
    recordsAContentHash: false,
    failureReason: 'keyDestroyed',
    reversible: false,
  }
}

/** ENC-581: the routes that may destroy a key, and the ones that may not. */
export function destructionAllowed(input: {
  route: 'itemDeletion' | 'oneItemRequest' | 'workspaceDeletion' | 'legalOrder'
  legalHoldActive: boolean
  unacknowledgedDevices: number
}): {
  allowed: boolean
  route: string
  refusal: 'legalHold' | 'devicesHaveNotAcknowledged' | 'notASeparateAction' | null
  recordedWithTheRouteName: true
} {
  const refusal = ((): 'legalHold' | 'devicesHaveNotAcknowledged' | 'notASeparateAction' | null => {
    if (input.legalHoldActive) return 'legalHold'
    if (input.route === 'legalOrder') return null
    if (input.unacknowledgedDevices > 0) return 'devicesHaveNotAcknowledged'
    return null
  })()
  return {
    allowed: refusal === null,
    route: input.route,
    refusal,
    recordedWithTheRouteName: true,
  }
}

/** ENC-582: wait seven days, then proceed with who answered. */
export function waitForDevices(input: {
  daysWaited: number
  devicesAcknowledged: number
  devicesSilent: number
  invalidatedDevices: number
}): {
  waitDays: number
  proceeds: boolean
  acknowledged: number
  unansweredRecordedOnTheTombstone: number
  waitExtendsForAnInvalidatedDevice: boolean
  acknowledgementCarriesTheDeviceKeyIdOnly: true
} {
  const waited = input.daysWaited >= DESTRUCTION_ACK_WAIT_DAYS
  return {
    waitDays: DESTRUCTION_ACK_WAIT_DAYS,
    proceeds: waited,
    acknowledged: input.devicesAcknowledged,
    unansweredRecordedOnTheTombstone: waited ? input.devicesSilent : 0,
    waitExtendsForAnInvalidatedDevice: input.invalidatedDevices > 0 && !waited,
    acknowledgementCarriesTheDeviceKeyIdOnly: true,
  }
}

/** ENC-583: one version's key, with the others left readable. */
export function destroyOneVersion(input: {
  version: 'first' | 'middle' | 'last'
  isCurrent: boolean
}): {
  allowed: boolean
  otherVersionsStayReadable: true
  versionStaysInTheHistoryAsUnreadable: boolean
  showsAPreviewOrSize: false
  availableWithEditRights: true
  routeRecorded: true
} {
  return {
    allowed: !input.isCurrent,
    otherVersionsStayReadable: true,
    versionStaysInTheHistoryAsUnreadable: !input.isCurrent,
    showsAPreviewOrSize: false,
    availableWithEditRights: true,
    routeRecorded: true,
  }
}

/** ENC-584: a workspace key goes last, after the content is confirmed gone. */
export function destroyWorkspaceKey(input: {
  contentDeletionSucceeded: boolean
  legalHoldActive: boolean
}): {
  sequence: readonly string[]
  destroysTheKey: boolean
  failureBetweenLeavesTheKeyInPlace: true
  legalHoldBlocksIt: boolean
  recordedInTheAuditExport: true
  exportContainsKeyMaterial: false
  touchesTheAccountsOwnKeyMaterial: false
} {
  return {
    sequence: ['deleteContent', 'destroyWorkspaceKey'],
    destroysTheKey: input.contentDeletionSucceeded && !input.legalHoldActive,
    failureBetweenLeavesTheKeyInPlace: true,
    legalHoldBlocksIt: input.legalHoldActive,
    recordedInTheAuditExport: true,
    exportContainsKeyMaterial: false,
    touchesTheAccountsOwnKeyMaterial: false,
  }
}

/** ENC-585: what the product can show, and what it cannot. */
export function destructionProof(input: { itemDestroyed: boolean }): {
  proofIsTheTombstonePlusWrappings: true
  showsWrappingCountAndAcknowledgedDevices: true
  showsAKeyValueOrFingerprint: false
  claimsAMemorisedKeyIsForgotten: false
  verificationAnswersDestroyed: boolean
  exportableWithTheAuditExport: true
  saysDestroyedNotGoneUntilTheJobCompletes: true
} {
  return {
    proofIsTheTombstonePlusWrappings: true,
    showsWrappingCountAndAcknowledgedDevices: true,
    showsAKeyValueOrFingerprint: false,
    claimsAMemorisedKeyIsForgotten: false,
    verificationAnswersDestroyed: input.itemDestroyed,
    exportableWithTheAuditExport: true,
    saysDestroyedNotGoneUntilTheJobCompletes: true,
  }
}

/** ENC-586: a destroyed version is destroyed for every reader at once. */
export function destructionInSharedItem(input: { readersWithTheVersionOpen: number }): {
  appliesToEveryWrapping: true
  readersSeeItUnreadableOnTheNextSync: boolean
  readersKeepACopyTheyMade: true
  conflictCopySharesTheKey: true
  conflictCopyBecomesUnreadable: true
  noticeNamesTheOwner: false
  shareOnTheItemSurvives: true
} {
  return {
    appliesToEveryWrapping: true,
    readersSeeItUnreadableOnTheNextSync: input.readersWithTheVersionOpen > 0,
    readersKeepACopyTheyMade: true,
    conflictCopySharesTheKey: true,
    conflictCopyBecomesUnreadable: true,
    noticeNamesTheOwner: false,
    shareOnTheItemSurvives: true,
  }
}

/** ENC-587: an upload for a tombstoned version is refused. */
export function destructionDuringSync(input: { uploadInFlight: boolean }): {
  refusesTheUpload: boolean
  reason: string
  keepsALocalCopyIfDeletionUnconfirmed: boolean
  localCopyBecomesUnreadableOnTheNextLock: true
  showsOneMessage: true
  retiresTheIdempotencyKey: true
  checkedInTheSameTransactionAsAcceptance: true
} {
  return {
    refusesTheUpload: input.uploadInFlight,
    reason: 'keyDestroyed',
    keepsALocalCopyIfDeletionUnconfirmed: input.uploadInFlight,
    localCopyBecomesUnreadableOnTheNextLock: true,
    showsOneMessage: true,
    retiresTheIdempotencyKey: true,
    checkedInTheSameTransactionAsAcceptance: true,
  }
}

/** ENC-588: withdrawal is possible before the tombstone and not after. */
export function withdrawDestruction(input: {
  tombstoneWritten: boolean
  requestedByThePerson: boolean
  requestedByAnOwner: boolean
}): {
  allowed: boolean
  refusal: 'permanent' | 'notTheRequester' | null
  windowIsTheWaitPlusTheQueue: true
  showsTheRemainingTime: true
  recordedWithActorAndTime: boolean
  itemStaysReadable: boolean
} {
  const mayWithdraw = input.requestedByThePerson || input.requestedByAnOwner
  const refusal = input.tombstoneWritten ? 'permanent' : mayWithdraw ? null : 'notTheRequester'
  return {
    allowed: refusal === null,
    refusal,
    windowIsTheWaitPlusTheQueue: true,
    showsTheRemainingTime: true,
    recordedWithActorAndTime: refusal === null,
    itemStaysReadable: refusal === null,
  }
}
