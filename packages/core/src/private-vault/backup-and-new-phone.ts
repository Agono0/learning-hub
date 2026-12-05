/**
 * Platform backups and a new phone (spec 27.46, ENC-450..459).
 *
 * The encrypted store and the wrapped device key are excluded from platform
 * backups by default, and the exclusion is a decision the person can see. A
 * restore that finds a store without its key says so instead of showing an
 * empty vault. A new phone enrols as a new device and never reads the old
 * phone's local copy. Nothing here writes, backs up or deletes: callers supply
 * the platform flags, the store state and the device list.
 */

export const BACKUP_NEVER_LIST = [
  'decryptedCache',
  'writeQueue',
  'plaintextExportInProgress',
  'pin',
  'unwrappedKey',
  'keyCheckValuePreimage',
] as const

export const BACKUP_LIMITS = [
  'aPlatformBackupCannotRestoreAVaultWhoseWrappedKeyDidNotComeBack',
  'aBackupCannotRestoreTheWriteQueue',
  'aNewPhoneCannotReadTheOldPhonesLocalCopy',
  'aRemovedDeviceKeepsWhateverWasUnlockedOnIt',
  'aPersonWithOneDeviceAndNoRecoveryRouteCanLoseTheVault',
  'aPlatformKeyStoreBackupIsOutsideTheVaultsControl',
] as const

export function backupLimits(): readonly string[] {
  return BACKUP_LIMITS
}

/** ENC-450: excluded by default, visible in settings, and the queue is never included. */
export function backupExclusion(input: { optedIn: boolean }): {
  excludedByDefault: true
  usesThePlatformMechanism: true
  statedInSettings: true
  includedOnlyWhenOptedIn: boolean
  wrappedKeyStillNeedsTheKeyStore: true
  writeQueueEverIncluded: false
  decryptedCacheEverIncluded: false
  appliesToTheNextBackupOnly: true
} {
  return {
    excludedByDefault: true,
    usesThePlatformMechanism: true,
    statedInSettings: true,
    includedOnlyWhenOptedIn: input.optedIn,
    wrappedKeyStillNeedsTheKeyStore: true,
    writeQueueEverIncluded: false,
    decryptedCacheEverIncluded: false,
    appliesToTheNextBackupOnly: true,
  }
}

/** ENC-451: a restored store without its key is a stated state, not an empty vault. */
export function restoredStore(input: { keyEntryPresent: boolean; keyVerifies: boolean }): {
  opens: boolean
  showsTheUnusableState: boolean
  offersSignInAndFetch: boolean
  offersRemoveTheLocalData: boolean
  showsTitlesFromTheRestoredStore: false
  verifiesAgainstACheckValue: true
  shownOncePerStart: true
} {
  const usable = input.keyEntryPresent && input.keyVerifies
  return {
    opens: usable,
    showsTheUnusableState: !usable,
    offersSignInAndFetch: !usable,
    offersRemoveTheLocalData: !usable,
    showsTitlesFromTheRestoredStore: false,
    verifiesAgainstACheckValue: true,
    shownOncePerStart: true,
  }
}

/** ENC-452: six things never go into a place the vault does not control. */
export function neverInABackup(): {
  never: readonly string[]
  enforcedByDirectoryAttribute: true
  tempExportDeletedInFinally: true
  crashLeftoversCleanedBeforeUnlock: true
  cleanupRunsEvenWhenLocked: true
  oneConstantUsedByEveryWriter: true
} {
  return {
    never: BACKUP_NEVER_LIST,
    enforcedByDirectoryAttribute: true,
    tempExportDeletedInFinally: true,
    crashLeftoversCleanedBeforeUnlock: true,
    cleanupRunsEvenWhenLocked: true,
    oneConstantUsedByEveryWriter: true,
  }
}

/** ENC-453: a new phone is a new enrolment, and the old device stays until removed. */
export function newPhone(input: { otherDeviceEnrolled: boolean; vaultLarge: boolean }): {
  runsTheCeremony: true
  ownDeviceKey: true
  ownWrappedVaultKey: true
  statesTheOldDeviceIsStillEnrolled: boolean
  fetchesFromTheService: true
  deviceToDeviceTransfer: false
  warnsWhenNoRecoveryRoute: boolean
  oldDeviceGetsASecurityNotice: boolean
  storageCheckBeforeResync: boolean
} {
  return {
    runsTheCeremony: true,
    ownDeviceKey: true,
    ownWrappedVaultKey: true,
    statesTheOldDeviceIsStillEnrolled: input.otherDeviceEnrolled,
    fetchesFromTheService: true,
    deviceToDeviceTransfer: false,
    warnsWhenNoRecoveryRoute: !input.otherDeviceEnrolled,
    oldDeviceGetsASecurityNotice: input.otherDeviceEnrolled,
    storageCheckBeforeResync: input.vaultLarge,
  }
}

/** ENC-454: moving platform is enrol, resync, remove, and no file is moved by hand. */
export function movePlatform(): {
  route: readonly string[]
  localExportImportIsTheRoute: false
  standardEncryptedExportAvailable: true
  oldStoreDeletedOnRemoval: true
  rememberedUnlockTransfers: false
  guideNamesFourSteps: true
  advisesARecoveryRouteFirst: true
} {
  return {
    route: ['enrolNewDevice', 'resync', 'removeOldDevice'],
    localExportImportIsTheRoute: false,
    standardEncryptedExportAvailable: true,
    oldStoreDeletedOnRemoval: true,
    rememberedUnlockTransfers: false,
    guideNamesFourSteps: true,
    advisesARecoveryRouteFirst: true,
  }
}

/** ENC-455: the old phone works until it is removed, and nothing removes it automatically. */
export function oldPhone(input: { removed: boolean; offline: boolean }): {
  staysFunctionalUntilRemoved: boolean
  removalOfferedInTheNoticeAndTheList: true
  deletesAtItsNextCheck: boolean
  removalShownImmediatelyInTheList: boolean
  autoRemoved: false
  removableWhileOffline: boolean
  inactiveAfterDays: number
} {
  return {
    staysFunctionalUntilRemoved: !input.removed,
    removalOfferedInTheNoticeAndTheList: true,
    deletesAtItsNextCheck: input.removed,
    removalShownImmediatelyInTheList: input.removed,
    autoRemoved: false,
    removableWhileOffline: input.offline,
    inactiveAfterDays: 30,
  }
}

/** ENC-456: a lost phone is handled by removal, which rotates the key and reaches only so far. */
export function lostPhone(): {
  deviceListReachableFromAnywhere: true
  removalTakesEffectAtItsNextCheck: true
  removalRotatesTheVaultKey: true
  contentAlreadyUnlockedStaysReadable: true
  offersSignOutEverywhere: true
  claimsRemoteWipe: false
  bothActionsAudited: true
} {
  return {
    deviceListReachableFromAnywhere: true,
    removalTakesEffectAtItsNextCheck: true,
    removalRotatesTheVaultKey: true,
    contentAlreadyUnlockedStaysReadable: true,
    offersSignOutEverywhere: true,
    claimsRemoteWipe: false,
    bothActionsAudited: true,
  }
}

/** ENC-457: hand over a phone in three steps, with the order stated. */
export function handOverPhone(): {
  checklist: readonly string[]
  orderMatters: true
  mentionsAPlatformBackupMayHoldTheStore: true
  mentionsAKeyStoreBackupIsOutsideControl: true
  removalFromAnotherDeviceCoversAResetPhone: true
  onePageWithThreeStepsAndTwoCaveats: true
  listShowsRemovedWithItsDate: true
} {
  return {
    checklist: ['removeTheDevice', 'confirmInTheDeviceList', 'resetThePhone'],
    orderMatters: true,
    mentionsAPlatformBackupMayHoldTheStore: true,
    mentionsAKeyStoreBackupIsOutsideControl: true,
    removalFromAnotherDeviceCoversAResetPhone: true,
    onePageWithThreeStepsAndTwoCaveats: true,
    listShowsRemovedWithItsDate: true,
  }
}

/** ENC-458: a removed device that reconnects stops, offers an export, then deletes. */
export function removedDeviceReturns(input: { choseExport: boolean }): {
  stopsSyncBeforeSending: true
  showsOneScreenWithWhoAndWhen: true
  offersAStandardEncryptedExport: boolean
  deletesStoreKeysAndQueue: boolean
  replaysTheQueue: false
  cannotBeDismissedWithoutAChoice: true
  sameScreenOnEveryPlatform: true
} {
  return {
    stopsSyncBeforeSending: true,
    showsOneScreenWithWhoAndWhen: true,
    offersAStandardEncryptedExport: input.choseExport,
    deletesStoreKeysAndQueue: true,
    replaysTheQueue: false,
    cannotBeDismissedWithoutAChoice: true,
    sameScreenOnEveryPlatform: true,
  }
}
