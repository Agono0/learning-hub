/**
 * Rotating the workspace key when someone leaves (spec 27.54, ENC-530..539).
 *
 * A departure revokes device keys and removes shares. Rotation is a separate,
 * approved decision that starts a new epoch, and it protects what is written
 * after it, never what was already read. These functions take counts, epochs and
 * platform facts and state what happens; none of them touch key material.
 */

export const KEY_ROTATION_LIMITS = [
  'cannotUnreadContentThePersonAlreadyReadOrCached',
  'cannotReachACopyOnADeviceThatNeverConnectsAgain',
  'cannotReEncryptHistoryWithoutTheOptionalJob',
  'cannotProtectAWorkspaceWithNoRecoveryRoute',
  'cannotPreventACurrentOwnerFromReadingEverything',
  'cannotHideEpochNumbersFromAReaderOfTheItemHeader',
] as const

export const ROTATION_TRIGGER_REASONS = [
  'thePersonHeldTheWorkspaceKey',
  'theWorkspacePolicyRequiresRotationOnDeparture',
  'anOwnerAskedForIt',
] as const

export function keyRotationLimits(): readonly string[] {
  return KEY_ROTATION_LIMITS
}

/** ENC-530: leaving revokes, and rotation is a separate decision. */
export function departure(input: {
  heldTheWorkspaceKey: boolean
  policyRequiresRotation: boolean
  ownerAsked: boolean
  guestWithItemLevelAccess: boolean
}): {
  revokesDeviceKeys: true
  removesShares: true
  rotationTriggered: boolean
  reason: string | null
  needsASecondApprover: boolean
  revocationPrecedesRotation: true
  epochChangedWithoutAReason: false
  guestTriggersNothing: boolean
} {
  const reason = input.ownerAsked
    ? 'anOwnerAskedForIt'
    : input.policyRequiresRotation
      ? 'theWorkspacePolicyRequiresRotationOnDeparture'
      : input.heldTheWorkspaceKey
        ? 'thePersonHeldTheWorkspaceKey'
        : null
  const triggered = reason !== null && !input.guestWithItemLevelAccess
  return {
    revokesDeviceKeys: true,
    removesShares: true,
    rotationTriggered: triggered,
    reason: triggered ? reason : null,
    needsASecondApprover: triggered && input.ownerAsked,
    revocationPrecedesRotation: true,
    epochChangedWithoutAReason: false,
    guestTriggersNothing: input.guestWithItemLevelAccess,
  }
}

/** ENC-531: a new epoch, and old content keeps the old one. */
export function epochAfterRotation(input: {
  currentEpoch: number
  itemEpoch: number
  rotationsSoFar: number
}): {
  currentEpoch: number
  itemEpoch: number
  incrementsPerRotation: true
  monotonic: boolean
  reusesANumber: false
  headerStatesTheEpochInClear: true
  oldKeyKeptWhileReferenced: true
  oldKeyFetchedOnDemand: true
  readerWithOnlyTheNewKeyReadsOldContent: boolean
} {
  return {
    currentEpoch: input.currentEpoch,
    itemEpoch: input.itemEpoch,
    incrementsPerRotation: true,
    monotonic: input.currentEpoch >= input.rotationsSoFar,
    reusesANumber: false,
    headerStatesTheEpochInClear: true,
    oldKeyKeptWhileReferenced: true,
    oldKeyFetchedOnDemand: true,
    readerWithOnlyTheNewKeyReadsOldContent: input.itemEpoch === input.currentEpoch,
  }
}

/** ENC-532: rotation limits future access and does not recall what was read. */
export function rotationNotUnread(input: { epochsReadable: number }): {
  cachedCopiesStayReadable: true
  neverConnectingDeviceUnaffected: true
  summaryListsEpochsWithCounts: boolean
  oneSentenceShown: true
  reEncryptingOldContentIsASeparateJob: true
  deviceWithTheOldKeyStillDecryptsOldItems: true
} {
  return {
    cachedCopiesStayReadable: true,
    neverConnectingDeviceUnaffected: true,
    summaryListsEpochsWithCounts: input.epochsReadable > 0,
    oneSentenceShown: true,
    reEncryptingOldContentIsASeparateJob: true,
    deviceWithTheOldKeyStillDecryptsOldItems: true,
  }
}

/** ENC-533: re-encryption is optional, batched and honest. */
export function reEncryptionJob(input: { items: number; restartedAtBatch: number }): {
  batchSize: number
  resumable: true
  currentVersionsOnly: true
  olderVersionsStayOnTheOldEpoch: true
  totalFixedAtStart: number
  itemsDone: number
  auditRowPerBatch: true
  auditRowCarriesTheEpochPair: true
  cancelLeavesAMixOfEpochs: true
  deletesTheOldKeyWhileHistoryReferencesIt: false
} {
  return {
    batchSize: 50,
    resumable: true,
    currentVersionsOnly: true,
    olderVersionsStayOnTheOldEpoch: true,
    totalFixedAtStart: input.items,
    itemsDone: Math.max(0, input.restartedAtBatch) * 50,
    auditRowPerBatch: true,
    auditRowCarriesTheEpochPair: true,
    cancelLeavesAMixOfEpochs: true,
    deletesTheOldKeyWhileHistoryReferencesIt: false,
  }
}

/** ENC-534: two cost lines, and neither decrypts anything. */
export function rotationCost(input: { items: number; versions: number; devices: number }): {
  items: number
  versions: number
  devices: number
  hoursEstimate: number
  warnsAboveItems: number
  warns: boolean
  decryptsNothing: true
  rotationAndReEncryptionCostsSeparate: true
  offlineDeviceKeepsWorkingUnderTheOldKey: true
} {
  const warns = input.items > 50000
  return {
    items: input.items,
    versions: input.versions,
    devices: input.devices,
    hoursEstimate: warns ? Math.ceil(input.items / 50000) * 2 : 0,
    warnsAboveItems: 50000,
    warns,
    decryptsNothing: true,
    rotationAndReEncryptionCostsSeparate: true,
    offlineDeviceKeepsWorkingUnderTheOldKey: true,
  }
}

/** ENC-535: a stale device's write is kept, never dropped. */
export function staleDeviceWrite(input: { pendingWrites: number }): {
  acceptsTheWrite: true
  epochRecordedOnTheWrite: true
  uploadsUnderTheOldEpoch: true
  theJobPicksItUp: true
  rejectsTheWrite: false
  dropsTheWrite: false
  noticeShown: boolean
  auditedWithTheEpoch: true
} {
  return {
    acceptsTheWrite: true,
    epochRecordedOnTheWrite: true,
    uploadsUnderTheOldEpoch: true,
    theJobPicksItUp: true,
    rejectsTheWrite: false,
    dropsTheWrite: false,
    noticeShown: input.pendingWrites > 0,
    auditedWithTheEpoch: true,
  }
}

/** ENC-536: one transaction for the epoch, one batch at a time for content. */
export function failedRotation(input: { failedStep: string }): {
  epochChangeIsOneTransaction: true
  keyStoredBeforeTheAnnouncement: true
  mixOfEpochsIsValid: true
  retryUsesAFreshKey: true
  itemMarkedWithAnEpochWhoseKeyIsMissing: false
  failedStepRecorded: string
  oneMessageWithRetry: true
  settingsShowEpochsInUse: true
} {
  return {
    epochChangeIsOneTransaction: true,
    keyStoredBeforeTheAnnouncement: true,
    mixOfEpochsIsValid: true,
    retryUsesAFreshKey: true,
    itemMarkedWithAnEpochWhoseKeyIsMissing: false,
    failedStepRecorded: input.failedStep,
    oneMessageWithRetry: true,
    settingsShowEpochsInUse: true,
  }
}

/** ENC-537: a rotation is reviewable by epoch, reason and counts. */
export function rotationAudit(): {
  rowKinds: readonly string[]
  recordsEpochsBeforeAndAfter: true
  recordsActorOrPolicy: true
  recordsCounts: true
  recordsKeyMaterial: false
  filterableByEpoch: true
  survivesDeletion: true
  appendOnly: true
} {
  return {
    rowKinds: ['decision', 'revocation', 'epochChange', 'reEncryptionBatch'],
    recordsEpochsBeforeAndAfter: true,
    recordsActorOrPolicy: true,
    recordsCounts: true,
    recordsKeyMaterial: false,
    filterableByEpoch: true,
    survivesDeletion: true,
    appendOnly: true,
  }
}

/** ENC-538: every owner gets the new key, and no recovery route means no rotation. */
export function rotationOwners(input: {
  owners: number
  recoveryRoutePresent: boolean
  invalidatedDevices: number
}): {
  wrapsForEveryOwner: boolean
  wrapsForTheRecoveryRoute: boolean
  refusedWithoutARecoveryRoute: boolean
  offlineOwnerCatchesUpOnConnect: true
  listsOwnersAndDeviceCounts: true
  removesTheDepartedWrapping: true
  invalidatedDeviceMustReEnrolFirst: boolean
} {
  return {
    wrapsForEveryOwner: input.owners > 0 && input.recoveryRoutePresent,
    wrapsForTheRecoveryRoute: input.recoveryRoutePresent,
    refusedWithoutARecoveryRoute: !input.recoveryRoutePresent,
    offlineOwnerCatchesUpOnConnect: true,
    listsOwnersAndDeviceCounts: true,
    removesTheDepartedWrapping: true,
    invalidatedDeviceMustReEnrolFirst: input.invalidatedDevices > 0,
  }
}
