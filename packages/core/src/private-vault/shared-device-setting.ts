/**
 * A vault opened on a shared device (spec 27.89, ENC-880..889).
 *
 * A shared device is a setting the person turns on. It shortens the unlock
 * lifetime and turns off the conveniences that leave a secret reachable. The
 * product cannot detect that a device is shared.
 */

export const SHARED_DEVICE_LIMITS = [
  'cannotDetectThatADeviceIsShared',
  'cannotKeepAKeyOutOfARunningProcessMemory',
  'cannotReachABrowsersCacheHistoryOrThePlatformsLogs',
  'cannotStopAScreenRecorderOrACamera',
  'cannotEraseTheEncryptedCopyOnTheDisk',
  'cannotShortenASessionOnADeviceThatRestoresABackgroundPage',
] as const

export const SHARED_IDLE_MINUTES = 5
export const HIDDEN_TAB_SECONDS = 30
export const SECRET_MASK_SECONDS = 1

export function sharedDeviceLimits(): readonly string[] {
  return SHARED_DEVICE_LIMITS
}

/** ENC-880: a shared device is a stated setting. */
export function sharedSetting(input: { turnedOn: boolean }): {
  storedOnTheDevice: true
  idleMinutes: number
  rememberThisDeviceAllowed: boolean
  locksOnceWhenTurnedOn: true
  detectedByTheProduct: false
} {
  return {
    storedOnTheDevice: true,
    idleMinutes: input.turnedOn ? SHARED_IDLE_MINUTES : 0,
    rememberThisDeviceAllowed: !input.turnedOn,
    locksOnceWhenTurnedOn: true,
    detectedByTheProduct: false,
  }
}

/** ENC-881: what the shared setting turns off. */
export function whatTheSettingTurnsOff(input: { turnedOn: boolean }): {
  copyRefused: boolean
  quickViewOff: boolean
  marksPasswordFields: true
  readsAndOpensStillWork: true
  changesWhatSyncs: false
  thePlatformManagerMayIgnoreTheMarker: true
} {
  return {
    copyRefused: input.turnedOn,
    quickViewOff: input.turnedOn,
    marksPasswordFields: true,
    readsAndOpensStillWork: true,
    changesWhatSyncs: false,
    thePlatformManagerMayIgnoreTheMarker: true,
  }
}

/** ENC-882: a vault left open on a shared device. */
export function idleLock(input: { hiddenSeconds: number }): {
  idleMinutes: number
  hiddenTabSeconds: number
  locksOnAHiddenTab: boolean
  clearsDecryptedSecrets: true
  signsThePersonOut: false
} {
  return {
    idleMinutes: SHARED_IDLE_MINUTES,
    hiddenTabSeconds: HIDDEN_TAB_SECONDS,
    locksOnAHiddenTab: input.hiddenSeconds >= HIDDEN_TAB_SECONDS,
    clearsDecryptedSecrets: true,
    signsThePersonOut: false,
  }
}

/** ENC-883: a second person unlocking on the same device. */
export function secondAccountUnlocks(input: { accountsUnlocked: number }): {
  unlockedAtOnce: number
  locksTheFirst: boolean
  keysInSeparateStorage: true
  cacheIsPerAccount: true
  signingOutOneLeavesTheOther: true
} {
  return {
    unlockedAtOnce: 1,
    locksTheFirst: input.accountsUnlocked > 1,
    keysInSeparateStorage: true,
    cacheIsPerAccount: true,
    signingOutOneLeavesTheOther: true,
  }
}

/** ENC-884: a shared device that is signed into a browser. */
export function browserSession(input: { accountHintOn: boolean }): {
  sessionTokenInMemoryOnly: true
  vaultKeyInBrowserStorage: false
  keepsTheAccountName: boolean
  reloadAsksForTheKey: true
  accountHintCanBeTurnedOff: true
} {
  return {
    sessionTokenInMemoryOnly: true,
    vaultKeyInBrowserStorage: false,
    keepsTheAccountName: input.accountHintOn,
    reloadAsksForTheKey: true,
    accountHintCanBeTurnedOff: true,
  }
}

/** ENC-885: what the vault leaves on a shared device. */
export function whatStaysOnTheDevice(): {
  list: readonly string[]
  clearsAllFour: true
  deletesTheAccountsDataInTheVault: false
  asksForTheKeyFirst: true
  reachesTheBrowsersCache: false
} {
  return {
    list: ['encryptedLocalCopy', 'accountHint', 'deviceSetting', 'logs'],
    clearsAllFour: true,
    deletesTheAccountsDataInTheVault: false,
    asksForTheKeyFirst: true,
    reachesTheBrowsersCache: false,
  }
}

/** ENC-886: a shared device that is lost. */
export function lostSharedDevice(input: { shared: boolean }): {
  showsLastSeenAndSharedFlag: true
  stopsSync: true
  refusesWritesAtTheNextCheck: true
  erasesTheEncryptedCopyOnTheDisk: false
  theDiskCopyStillOpensWithTheKey: true
  recordedInTheAuditLog: true
} {
  return {
    showsLastSeenAndSharedFlag: true,
    stopsSync: true,
    refusesWritesAtTheNextCheck: true,
    erasesTheEncryptedCopyOnTheDisk: false,
    theDiskCopyStillOpensWithTheKey: true,
    recordedInTheAuditLog: true,
  }
}

/** ENC-887: a shared device used for a recovery. */
export function recoveryOnASharedDevice(input: { sharedSettingKnown: boolean }): {
  warnsOnce: true
  namesPrintingAndRemoval: true
  blocks: false
  turnsTheSettingOnByDefault: boolean
  writesTheKeyToBrowserStorage: false
} {
  return {
    warnsOnce: true,
    namesPrintingAndRemoval: true,
    blocks: false,
    turnsTheSettingOnByDefault: !input.sharedSettingKnown,
    writesTheKeyToBrowserStorage: false,
  }
}

/** ENC-888: a shared device with a second screen. */
export function focusLost(input: { sharedSettingOn: boolean }): {
  masksWithinSeconds: number
  masksARevealedSecret: boolean
  locksTheVault: false
  detectsScreenSharing: false
} {
  return {
    masksWithinSeconds: SECRET_MASK_SECONDS,
    masksARevealedSecret: input.sharedSettingOn,
    locksTheVault: false,
    detectsScreenSharing: false,
  }
}
