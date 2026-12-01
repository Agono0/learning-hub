/**
 * Signing out and switching accounts (spec 27.40, ENC-390..399).
 *
 * A sign out runs four steps in a fixed order: end the session, zero the keys,
 * delete the decrypted cache, then clear the UI state. The device key stays on
 * the device wrapped, because signing out is not removing the device. The rest
 * of this module is the honest half: what the sweep cannot reach, what a
 * browser keeps, and what a sign out cannot undo. Nothing here wipes memory,
 * deletes files or ends a session: callers report what each step did.
 */

export const SAVE_WAIT_MS = 2000
export const WEB_HIDDEN_LOCK_MS = 15 * 60 * 1000
export const WEB_SHORT_LOCK_MS = 2 * 60 * 1000
export const SIGN_OUT_RECOVERY_VIEW_DAYS = 7
export const INACTIVE_DEVICE_DAYS = 30

export const SIGN_OUT_LIMITS = [
  'aSignOutCannotReachACopyAnotherPersonAlreadySaw',
  'aSignOutCannotClearTheBrowsersBackForwardCacheEverywhere',
  'aSignOutCannotDeleteFilesThePersonDownloaded',
  'aSignOutCannotZeroAKeyThePlatformCopiedIntoItsOwnMemory',
  'aSignOutCannotUndoADeviceSomeoneElseAlreadyUnlocked',
  'aSignOutCannotHelpAPersonWhoForgotThePin',
] as const

export function signOutLimits(): readonly string[] {
  return SIGN_OUT_LIMITS
}

/** ENC-390: four steps in order, complete only when all four report success. */
export function signOutSteps(input: { allStepsSucceeded: boolean }): {
  order: readonly string[]
  complete: boolean
  staysSignedInOnFailure: boolean
  deviceKeyStaysWrapped: true
  encryptedContentMayStay: true
  serverTriggeredRunsTheSameSteps: true
} {
  return {
    order: ['endSession', 'zeroKeys', 'deleteCache', 'clearUi'],
    complete: input.allStepsSucceeded,
    staysSignedInOnFailure: !input.allStepsSucceeded,
    deviceKeyStaysWrapped: true,
    encryptedContentMayStay: true,
    serverTriggeredRunsTheSameSteps: true,
  }
}

/** ENC-391: keys live in buffers the vault can overwrite, and the sweep runs twice. */
export function keySweep(input: {
  registeredBefore: number
  registeredAfter: number
  saveInFlight: boolean
}): {
  heldInBuffersNotStrings: true
  sweepsTwice: true
  waitsForSaveUpToMs: number
  leftRegistered: number
  defectLogged: boolean
  countsInDebugLog: true
  platformCopiesCannotBeZeroed: true
} {
  const left = Math.max(0, input.registeredAfter)
  return {
    heldInBuffersNotStrings: true,
    sweepsTwice: true,
    waitsForSaveUpToMs: input.saveInFlight ? SAVE_WAIT_MS : 0,
    leftRegistered: left,
    defectLogged: left > 0,
    countsInDebugLog: true,
    platformCopiesCannotBeZeroed: true,
  }
}

/** ENC-392: the decrypted cache and what the platform may keep. */
export function cacheDelete(input: { entries: number }): {
  deletesOwnStorage: true
  deletesInMemoryStore: true
  deletesThumbnailsAndTemps: true
  clearsServiceWorkerCache: true
  clearsBackForwardCache: false
  deletesDownloadedFiles: false
  crashMarkerFinishesOnNextStart: true
  removed: number
} {
  return {
    deletesOwnStorage: true,
    deletesInMemoryStore: true,
    deletesThumbnailsAndTemps: true,
    clearsServiceWorkerCache: true,
    clearsBackForwardCache: false,
    deletesDownloadedFiles: false,
    crashMarkerFinishesOnNextStart: true,
    removed: input.entries,
  }
}

/** ENC-393: a switch signs the first account out fully before the second starts. */
export function switchAccount(): {
  runsSignOutFirst: true
  ownDeviceKeyPerAccount: true
  ownCacheNamespacePerAccount: true
  ownUnlockPerAccount: true
  deletesFirstAccountContent: true
  showsNameAndAvatarOnly: true
  interruptedSwitchLeavesFirstSignedOut: true
} {
  return {
    runsSignOutFirst: true,
    ownDeviceKeyPerAccount: true,
    ownCacheNamespacePerAccount: true,
    ownUnlockPerAccount: true,
    deletesFirstAccountContent: true,
    showsNameAndAvatarOnly: true,
    interruptedSwitchLeavesFirstSignedOut: true,
  }
}

/** ENC-394: signing out keeps the device enrolled, removing it does not. */
export function removeVersusSignOut(input: { removing: boolean }): {
  keepsWrappedDeviceKey: boolean
  deletesLocalStoreAndQueue: boolean
  cannotBeUndoneOnThatDevice: boolean
  differenceStatedInOneSentence: true
  warnsAboutUnsentWrites: boolean
  deletesTheAccount: false
} {
  return {
    keepsWrappedDeviceKey: !input.removing,
    deletesLocalStoreAndQueue: input.removing,
    cannotBeUndoneOnThatDevice: input.removing,
    differenceStatedInOneSentence: true,
    warnsAboutUnsentWrites: input.removing,
    deletesTheAccount: false,
  }
}

/** ENC-395: the web client treats a hidden tab and a closed tab as lock and sign out. */
export function webClient(input: { hiddenMs: number }): {
  noStoreHeaders: true
  keysInMemoryOnly: true
  locksWhenHidden: boolean
  tabCloseEndsSession: true
  shortLockOptionMs: number
  restoreComesBackLocked: true
  offersRememberThisDevice: false
} {
  return {
    noStoreHeaders: true,
    keysInMemoryOnly: true,
    locksWhenHidden: input.hiddenMs >= WEB_HIDDEN_LOCK_MS,
    tabCloseEndsSession: true,
    shortLockOptionMs: WEB_SHORT_LOCK_MS,
    restoreComesBackLocked: true,
    offersRememberThisDevice: false,
  }
}

/** ENC-396: queued work is never dropped silently on the way out. */
export function unsentWork(input: { queued: number }): {
  showsCountAndOldestTime: boolean
  offersWaitKeepOrDiscard: true
  keepsCiphertextOnly: true
  recoveryViewDays: number
  defaultsToDiscard: false
  discardNeedsSecondConfirmation: true
  serverTriggeredKeepsTheQueue: true
} {
  return {
    showsCountAndOldestTime: input.queued > 0,
    offersWaitKeepOrDiscard: true,
    keepsCiphertextOnly: true,
    recoveryViewDays: SIGN_OUT_RECOVERY_VIEW_DAYS,
    defaultsToDiscard: false,
    discardNeedsSecondConfirmation: true,
    serverTriggeredKeepsTheQueue: true,
  }
}

/** ENC-397: one device's sign out leaves the others alone. */
export function otherSessions(input: { signOutEverywhere: boolean }): {
  endsOnlyThisDevice: boolean
  deviceListShowsLastActive: true
  signOutEverywhereEndsEverySession: boolean
  removesDevices: false
  showsWhatADeviceViews: false
  inactiveAfterDays: number
} {
  return {
    endsOnlyThisDevice: !input.signOutEverywhere,
    deviceListShowsLastActive: true,
    signOutEverywhereEndsEverySession: input.signOutEverywhere,
    removesDevices: false,
    showsWhatADeviceViews: false,
    inactiveAfterDays: INACTIVE_DEVICE_DAYS,
  }
}

/** ENC-398: the incident path offers more than a sign out and promises less. */
export function incidentPath(): {
  offersSignOutEverywhere: true
  offersPasswordChange: true
  offersDeviceReview: true
  offersWorkspaceKeyRotationWithCost: true
  promisesRevokingACopy: false
  writesAnAuditEntry: true
  asksToDeleteTheAccount: false
} {
  return {
    offersSignOutEverywhere: true,
    offersPasswordChange: true,
    offersDeviceReview: true,
    offersWorkspaceKeyRotationWithCost: true,
    promisesRevokingACopy: false,
    writesAnAuditEntry: true,
    asksToDeleteTheAccount: false,
  }
}
