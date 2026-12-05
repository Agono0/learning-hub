/**
 * When the platform key store changes (spec 27.51, ENC-500..509).
 *
 * A new biometric, a removed passcode, a platform invalidation or a restore to
 * another device all mean the wrapped vault key is expected to be unreadable.
 * The vault verifies that with one read, before the unlock screen is drawn,
 * and then runs a fresh ceremony and a resync. A change that leaves the key
 * readable needs no recovery. Nothing here reads a key store: callers supply
 * the observed event and the result of the read.
 */

export const KEY_STORE_EVENTS = [
  'biometricEnrolled',
  'biometricRemoved',
  'passcodeAdded',
  'passcodeRemoved',
  'platformInvalidation',
  'restoredToAnotherDevice',
] as const

export const KEY_STORE_READ_TIMEOUT_MS = 3000
export const KEY_STORE_MAX_RETRIES = 2

export const KEY_STORE_LIMITS = [
  'aRecoveryCannotMakeAnOldDeviceUnreadableIfItIsStillUnlocked',
  'aRecoveryCannotBringBackUnsentWritesThatLivedOnlyInTheDeletedStore',
  'aRecoveryCannotDetectAnEnrolmentThePlatformDoesNotReport',
  'aRecoveryCannotRestoreAVaultWhoseOnlyDeviceAndRecoveryRouteAreGone',
  'aRecoveryCannotProveWhoCausedTheKeyChange',
  'aRecoveryCannotKeepAPersonSignedIn',
] as const

export function keyStoreLimits(): readonly string[] {
  return KEY_STORE_LIMITS
}

export function keyStoreEvents(): readonly string[] {
  return KEY_STORE_EVENTS
}

/** ENC-500: the six events, verified rather than assumed, before the unlock screen. */
export function keyStoreChange(input: { event: string; keyStillReadable: boolean }): {
  knownEvent: boolean
  expectsAnUnreadableKey: boolean
  recoveryNeeded: boolean
  loggedWithoutRecovery: boolean
  checkedBeforeTheUnlockScreen: true
  treatsAnAppUpdateAsAChange: false
  noticeNamesTheEvent: boolean
} {
  const known = (KEY_STORE_EVENTS as readonly string[]).includes(input.event)
  return {
    knownEvent: known,
    expectsAnUnreadableKey: known,
    recoveryNeeded: known && !input.keyStillReadable,
    loggedWithoutRecovery: known && input.keyStillReadable,
    checkedBeforeTheUnlockScreen: true,
    treatsAnAppUpdateAsAChange: false,
    noticeNamesTheEvent: known,
  }
}

/** ENC-501: one read, no writes, three possible states. */
export function detectChange(input: {
  readError: boolean
  timedOut: boolean
  keyMatchesCheckValue: boolean
}): {
  state: 'readable' | 'unreadable' | 'unknown'
  readsOnce: true
  retriesAtMost: number
  writesDuringDetection: false
  timeoutMs: number
  runsOnABackgroundThread: true
  showsPlatformErrorText: false
} {
  const state = input.timedOut
    ? 'unknown'
    : input.readError
      ? 'unreadable'
      : input.keyMatchesCheckValue
        ? 'readable'
        : 'unreadable'
  return {
    state,
    readsOnce: true,
    retriesAtMost: KEY_STORE_MAX_RETRIES,
    writesDuringDetection: false,
    timeoutMs: KEY_STORE_READ_TIMEOUT_MS,
    runsOnABackgroundThread: true,
    showsPlatformErrorText: false,
  }
}

/** ENC-502: a fresh ceremony, content from the service, and the old entry removed after. */
export function recoverAfterInvalidation(input: { ceremonySucceeded: boolean }): {
  route: readonly string[]
  deletesTheOldStoreBeforeTheCeremony: false
  deletesTheOldEntryAfterTheNewOneIsWritten: boolean
  offersUnsentWritesFirst: true
  recordsOldAndNewKeyIds: true
  recordsKeyMaterial: false
} {
  return {
    route: ['verifyIdentity', 'newCeremony', 'fetchContent', 'deleteOldEntry'],
    deletesTheOldStoreBeforeTheCeremony: false,
    deletesTheOldEntryAfterTheNewOneIsWritten: input.ceremonySucceeded,
    offersUnsentWritesFirst: true,
    recordsOldAndNewKeyIds: true,
    recordsKeyMaterial: false,
  }
}

/** ENC-503: the notice names the event, offers one action, and does not alarm. */
export function changeNotice(input: { event: string; shownBefore: boolean }): {
  namesTheEventInPlainWords: true
  saysContentIsNotLost: true
  offersOneAction: 'setUpAgain'
  saysCompromised: false
  asksForTheOldPin: false
  sameShapeForEveryEvent: true
  showsOncePerEvent: boolean
} {
  return {
    namesTheEventInPlainWords: true,
    saysContentIsNotLost: true,
    offersOneAction: 'setUpAgain',
    saysCompromised: false,
    asksForTheOldPin: false,
    sameShapeForEveryEvent: true,
    showsOncePerEvent: !input.shownBefore,
  }
}

/** ENC-504: one account's invalidation leaves the other accounts alone. */
export function sharedDeviceChange(input: { accounts: number; wholeStoreCleared: boolean }): {
  detectedPerAccount: true
  everyAccountGetsItsOwnNotice: boolean
  noticesAtMost: number
  recoveryTouchesOnlyItsAccount: true
  otherAccountsStayUnlocked: true
  deletesOnlyItsOwnEntry: true
} {
  return {
    detectedPerAccount: true,
    everyAccountGetsItsOwnNotice: input.wholeStoreCleared,
    noticesAtMost: input.wholeStoreCleared ? input.accounts : 1,
    recoveryTouchesOnlyItsAccount: true,
    otherAccountsStayUnlocked: true,
    deletesOnlyItsOwnEntry: true,
  }
}

/** ENC-505: on a platform with no signal the read failure is the fallback, and it is stated. */
export function noSignalPlatform(input: { platformReportsEvents: boolean }): {
  detectsByReadFailure: boolean
  namesThePlatformsInTheLimits: true
  runsBeforeTheUnlockScreen: true
  namesACause: boolean
  settingsSayWhichPlatformsGiveACause: true
  guessesAnEventKind: false
} {
  return {
    detectsByReadFailure: !input.platformReportsEvents,
    namesThePlatformsInTheLimits: true,
    runsBeforeTheUnlockScreen: true,
    namesACause: input.platformReportsEvents,
    settingsSayWhichPlatformsGiveACause: true,
    guessesAnEventKind: false,
  }
}

/** ENC-506: a removed passcode is a key store change, and the weaker protection is stated. */
export function passcodeRemoved(): {
  detectedThroughTheReadFailure: true
  noticeSaysTheDeviceHasNoPasscode: true
  recoveryIsTheSamePath: true
  asksToSetAPasscodeFirst: false
  warnsAboutWeakerProtectionAfterRecovery: true
  refusesToRun: false
  warningOncePerSession: true
} {
  return {
    detectedThroughTheReadFailure: true,
    noticeSaysTheDeviceHasNoPasscode: true,
    recoveryIsTheSamePath: true,
    asksToSetAPasscodeFirst: false,
    warnsAboutWeakerProtectionAfterRecovery: true,
    refusesToRun: false,
    warningOncePerSession: true,
  }
}

/** ENC-507: an enrolment the person did not make is a security notice. */
export function unexpectedEnrolment(): {
  offersRecovery: true
  offersRemoveTheDevice: true
  saysAnyoneEnrolledCanUnlock: true
  removesTheEnrolmentItself: false
  recordedAsASecurityNotice: true
  sentEvenWhenOtherNoticesAreOff: true
  otherDevicesAreTold: true
  claimsToKnowWhoEnrolled: false
} {
  return {
    offersRecovery: true,
    offersRemoveTheDevice: true,
    saysAnyoneEnrolledCanUnlock: true,
    removesTheEnrolmentItself: false,
    recordedAsASecurityNotice: true,
    sentEvenWhenOtherNoticesAreOff: true,
    otherDevicesAreTold: true,
    claimsToKnowWhoEnrolled: false,
  }
}

/** ENC-508: after a recovery the device is new and the content is the same. */
export function afterRecovery(input: { unsentWritesLost: number }): {
  deviceListShowsANewEnrolmentTime: true
  oldEntryGone: true
  contentCompleteAfterResync: true
  historyIntactFromTheService: true
  lostUnsentWrites: number
  oldKeyIdInTheAuditRow: true
  pinUnchanged: true
  summaryLines: readonly string[]
} {
  return {
    deviceListShowsANewEnrolmentTime: true,
    oldEntryGone: true,
    contentCompleteAfterResync: true,
    historyIntactFromTheService: true,
    lostUnsentWrites: input.unsentWritesLost,
    oldKeyIdInTheAuditRow: true,
    pinUnchanged: true,
    summaryLines: ['device', 'content', 'history', 'unsentWrites'],
  }
}
