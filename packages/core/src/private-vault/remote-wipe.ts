/**
 * Wiping a lost device from a distance (spec 27.58, ENC-570..579).
 *
 * A wipe is a queued command that destroys the local store, the journal, the
 * wrapped key and the cache on the device that receives it, and revokes that
 * device's refresh token at queue time so it cannot fetch more. It never
 * touches the service copy and it never reaches a copy made outside the app.
 * These functions take the device state as input and state what happens.
 */

export const REMOTE_WIPE_LIMITS = [
  'cannotReachADeviceThatNeverConnectsAgain',
  'cannotEraseContentAlreadyCopiedOffTheDevice',
  'cannotEraseAPlatformBackupMadeOutsideTheProduct',
  'cannotProveEveryByteIsGoneFromTheStorageMedium',
  'cannotRecoverWhatWasTypedOnThatDeviceAndNeverUploaded',
  'cannotUndoItself',
] as const

export const WIPE_QUEUE_DAYS = 90
export const WIPE_ATTEMPTS_PER_START = 3
export const WIPE_CLOSING_MESSAGE_SECONDS = 5
export const WIPE_WRITE_WAIT_SECONDS = 10

export function remoteWipeLimits(): readonly string[] {
  return REMOTE_WIPE_LIMITS
}

/** ENC-570: one action with a stated scope, in a stated order. */
export function remoteWipe(input: { deviceNameConfirmed: boolean }): {
  queuedOnTheService: true
  destroysInOrder: readonly string[]
  removesTheRefreshToken: true
  touchesTheServiceCopy: false
  confirmsTheDeviceByNameAndLastConnection: boolean
  irreversibleOnTheDevice: true
} {
  return {
    queuedOnTheService: true,
    destroysInOrder: ['wrappedKey', 'store', 'journal', 'cache', 'refreshToken'],
    removesTheRefreshToken: true,
    touchesTheServiceCopy: false,
    confirmsTheDeviceByNameAndLastConnection: input.deviceNameConfirmed,
    irreversibleOnTheDevice: true,
  }
}

/** ENC-571: what a wipe reaches, and the four places it does not. */
export function wipeReach(): {
  reaches: readonly string[]
  doesNotReach: readonly string[]
  listsTheFourPlacesBeforeConfirmation: true
  touchesAPathOutsideTheAppDirectory: false
} {
  return {
    reaches: ['appPrivateDirectory', 'keyStoreEntry', 'cache', 'ownDomainCookies'],
    doesNotReach: [
      'aPhotoSavedFromTheApp',
      'aFileExportedToTheDevice',
      'aCopyInAnotherAppsStorage',
      'aBackupInThePersonsOwnCloud',
    ],
    listsTheFourPlacesBeforeConfirmation: true,
    touchesAPathOutsideTheAppDirectory: false,
  }
}

/** ENC-572: a wipe that is never delivered is pending, not done. */
export function wipeNeverConnects(input: { daysQueued: number }): {
  state: 'pendingWipe' | 'expired'
  queueDays: number
  tokenRevokedAtQueueTime: true
  claimsTheDeviceWasWiped: false
  saysItWillWipeOnTheNextConnection: true
  saysCachedContentStaysReadable: true
  keptInTheRecordAfterExpiry: true
} {
  const expired = input.daysQueued >= WIPE_QUEUE_DAYS
  return {
    state: expired ? 'expired' : 'pendingWipe',
    queueDays: WIPE_QUEUE_DAYS,
    tokenRevokedAtQueueTime: true,
    claimsTheDeviceWasWiped: false,
    saysItWillWipeOnTheNextConnection: true,
    saysCachedContentStaysReadable: true,
    keptInTheRecordAfterExpiry: true,
  }
}

/** ENC-573: key first, so a partial wipe still leaves nothing readable. */
export function wipeFailsPartway(input: { failedStep: string; attemptsThisStart: number }): {
  order: readonly string[]
  readableAfterAFailurePastTheKey: false
  contentReadableIfTheKeyStepFailed: boolean
  failedStepRecorded: string
  retriesOnTheNextStart: true
  attemptsPerStart: number
  reportsThatManualRemovalIsNeeded: boolean
  staysPending: true
} {
  return {
    order: ['wrappedKey', 'store', 'cache', 'refreshToken'],
    readableAfterAFailurePastTheKey: false,
    contentReadableIfTheKeyStepFailed: input.failedStep === 'wrappedKey',
    failedStepRecorded: input.failedStep,
    retriesOnTheNextStart: true,
    attemptsPerStart: WIPE_ATTEMPTS_PER_START,
    reportsThatManualRemovalIsNeeded: input.attemptsThisStart >= WIPE_ATTEMPTS_PER_START,
    staysPending: true,
  }
}

/** ENC-574: a signed completion report, and what it proves. */
export function wipeCompletionReport(input: {
  signedWithTheDeviceKey: boolean
  knownWipeId: boolean
}): {
  accepted: boolean
  marksTheWipeDone: boolean
  carriesTheWipeIdAndATime: true
  carriesContent: false
  refusedUnsignedReport: boolean
  provesEveryByteIsGone: false
} {
  const accepted = input.signedWithTheDeviceKey && input.knownWipeId
  return {
    accepted,
    marksTheWipeDone: accepted,
    carriesTheWipeIdAndATime: true,
    carriesContent: false,
    refusedUnsignedReport: !input.signedWithTheDeviceKey,
    provesEveryByteIsGone: false,
  }
}

/** ENC-575: a wipe on an online device runs inside a minute. */
export function wipeWhileOnline(input: { midWrite: boolean }): {
  runsWithinSeconds: number
  showsAClosingMessage: true
  closingMessageSeconds: number
  showsASignInScreenAfterwards: false
  waitsForTheWriteToCommitOrFail: boolean
  writeWaitCapSeconds: number
  storeEmptyAfterwards: true
} {
  return {
    runsWithinSeconds: 60,
    showsAClosingMessage: true,
    closingMessageSeconds: WIPE_CLOSING_MESSAGE_SECONDS,
    showsASignInScreenAfterwards: false,
    waitsForTheWriteToCommitOrFail: input.midWrite,
    writeWaitCapSeconds: WIPE_WRITE_WAIT_SECONDS,
    storeEmptyAfterwards: true,
  }
}

/** ENC-576: an admin wiping a managed device needs a second admin and a reason. */
export function adminWipe(input: {
  admins: number
  reason: 'lost' | 'stolen' | 'departing' | 'suspectedCompromise'
}): {
  requiresTwoAdmins: true
  allowed: boolean
  reason: string
  reasonSet: readonly string[]
  notifiesThePersonAtQueueTime: boolean
  delaysTheNoticeForSuspectedCompromise: boolean
  removesThePersonsAccount: false
  changesTheirShares: false
  recordNamesBothAdmins: true
} {
  const compromise = input.reason === 'suspectedCompromise'
  return {
    requiresTwoAdmins: true,
    allowed: input.admins >= 2,
    reason: input.reason,
    reasonSet: ['lost', 'stolen', 'departing', 'suspectedCompromise'],
    notifiesThePersonAtQueueTime: !compromise,
    delaysTheNoticeForSuspectedCompromise: compromise,
    removesThePersonsAccount: false,
    changesTheirShares: false,
    recordNamesBothAdmins: true,
  }
}

/** ENC-577: pending writes on a wiped device never reach the service. */
export function wipeAndOfflineQueue(input: { pendingWrites: number }): {
  uploadsPendingWritesAfterTheWipe: false
  pendingCountRecorded: number
  showsTheCountInOneLine: true
  showsTitles: false
  uploadedButUnacknowledgedIsNotClaimed: true
} {
  return {
    uploadsPendingWritesAfterTheWipe: false,
    pendingCountRecorded: input.pendingWrites,
    showsTheCountInOneLine: true,
    showsTitles: false,
    uploadedButUnacknowledgedIsNotClaimed: true,
  }
}

/** ENC-578: the record, append only, no content. */
export function wipeRecord(): {
  fields: readonly string[]
  holdsTitlesOrContent: false
  holdsKeyMaterial: false
  readableByThePerson: true
  readableByAnAdminForAManagedDevice: true
  filterableByState: true
  appendOnly: true
} {
  return {
    fields: [
      'requester',
      'reason',
      'queueTime',
      'deliveryTime',
      'completionTime',
      'pendingCount',
      'state',
    ],
    holdsTitlesOrContent: false,
    holdsKeyMaterial: false,
    readableByThePerson: true,
    readableByAnAdminForAManagedDevice: true,
    filterableByState: true,
    appendOnly: true,
  }
}
