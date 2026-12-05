/**
 * Where the key lives in a browser tab (spec 27.53, ENC-520..529).
 *
 * A browser has no enclave and no native process. The key is a non-extractable
 * handle in one tab's memory, nothing about it is written to storage, and every
 * way a tab can lose its state is treated as a lock rather than a bug. These
 * functions take the platform facts as input and state the rules.
 */

export const BROWSER_TAB_LIMITS = [
  'cannotProtectContentFromABrowserExtensionOrInjectedScript',
  'cannotKeepTheVaultUnlockedAcrossAReload',
  'cannotBlockAScreenshotOrAClipboardCopy',
  'cannotDecryptOfflineWithoutAnUnlockedTab',
  'cannotPromiseANonExtractableKeyIsUnreachableByABrowserFlaw',
  'cannotProtectAgainstACompromisedBrowserBuild',
] as const

export const BROWSER_STORAGE_ALLOWED = [
  'ciphertext',
  'itemMetadata',
  'offlineReadCache',
  'sessionCookieIdentifyingTheAccount',
] as const

export const BROWSER_STORAGE_FORBIDDEN = [
  'rawKey',
  'unwrappedKey',
  'wrappedKey',
  'pin',
  'anyDerivedValueThatAloneUnlocks',
  'unlockState',
] as const

export function browserTabLimits(): readonly string[] {
  return BROWSER_TAB_LIMITS
}

/** ENC-520: one non-extractable handle, held in a closure. */
export function tabKeyHandle(input: { extractable: boolean }): {
  extractable: boolean
  rawKeyKeptAfterImport: false
  importBufferOverwritten: true
  closureScoped: true
  productionAccessor: false
  structuredCloneable: boolean
  secondTabCanReceiveIt: false
  lockStateComesFromTheHandle: true
} {
  return {
    extractable: input.extractable,
    rawKeyKeptAfterImport: false,
    importBufferOverwritten: true,
    closureScoped: true,
    productionAccessor: false,
    structuredCloneable: input.extractable,
    secondTabCanReceiveIt: false,
    lockStateComesFromTheHandle: true,
  }
}

/** ENC-521: a reload locks, and that cost is the point. */
export function tabReload(input: { draftPending: boolean }): {
  restoresTheHandleFromStorage: false
  startsLocked: true
  unlockPerTab: true
  draftRecoveryBeforeTheLockScreen: boolean
  lockScreenBeforeAnyContent: true
  costsOnePinEntry: true
  writesKeyMaterialToStorage: false
} {
  return {
    restoresTheHandleFromStorage: false,
    startsLocked: true,
    unlockPerTab: true,
    draftRecoveryBeforeTheLockScreen: input.draftPending,
    lockScreenBeforeAnyContent: true,
    costsOnePinEntry: true,
    writesKeyMaterialToStorage: false,
  }
}

/** ENC-522: one allowlist, and nothing outside it is written. */
export function browserStorageAllowlist(input: { attemptedKeys: readonly string[] }): {
  allowed: readonly string[]
  forbidden: readonly string[]
  singleConstant: true
  outsideTheAllowlist: readonly string[]
  enforcement: 'tested'
  sessionCookieUnlocksTheVault: false
} {
  const allowed: readonly string[] = BROWSER_STORAGE_ALLOWED
  const outside = input.attemptedKeys.filter((key) => !allowed.includes(key))
  return {
    allowed,
    forbidden: BROWSER_STORAGE_FORBIDDEN,
    singleConstant: true,
    outsideTheAllowlist: outside,
    enforcement: 'tested',
    sessionCookieUnlocksTheVault: false,
  }
}

/** ENC-523: a discarded tab comes back locked. */
export function discardedTab(input: { pendingWrites: number }): {
  comesBackLocked: true
  reconstructsTheHandle: false
  inFlightReportedAsNotCompleted: true
  pendingWritesReconciledOnUnlock: number
  timeoutStillApplies: true
  keepAliveAttempted: false
  assumesPendingWritesApplied: false
} {
  return {
    comesBackLocked: true,
    reconstructsTheHandle: false,
    inFlightReportedAsNotCompleted: true,
    pendingWritesReconciledOnUnlock: input.pendingWrites,
    timeoutStillApplies: true,
    keepAliveAttempted: false,
    assumesPendingWritesApplied: false,
  }
}

/** ENC-524: two tabs, two handles, no borrowing. */
export function twoBrowserTabs(input: { tabs: number }): {
  eachTabUnlocksItsOwn: true
  crossTabDecryption: false
  closingOneLeavesTheOtherUnlocked: boolean
  pinPerTab: true
  deepLinkSurvivesTheLockScreen: true
  conflictsFollowTheSyncRules: true
  crossTabMessagesCarryPlaintext: false
} {
  return {
    eachTabUnlocksItsOwn: true,
    crossTabDecryption: false,
    closingOneLeavesTheOtherUnlocked: input.tabs > 1,
    pinPerTab: true,
    deepLinkSurvivesTheLockScreen: true,
    conflictsFollowTheSyncRules: true,
    crossTabMessagesCarryPlaintext: false,
  }
}

/** ENC-525: a restored page is a new load. */
export function backForwardCache(input: { handlePresent: boolean; pastTimeout: boolean }): {
  treatedAsANewLoad: true
  showsContent: boolean
  checksTheTimeoutBeforeContent: true
  checkRunsBeforePaint: true
  showsPreLockContent: false
  reliesOnTheBrowserClearingTheCache: false
  spinnerInsteadOfTheLockScreen: false
} {
  return {
    treatedAsANewLoad: true,
    showsContent: input.handlePresent && !input.pastTimeout,
    checksTheTimeoutBeforeContent: true,
    checkRunsBeforePaint: true,
    showsPreLockContent: false,
    reliesOnTheBrowserClearingTheCache: false,
    spinnerInsteadOfTheLockScreen: false,
  }
}

/** ENC-526: the service worker never holds a key. */
export function serviceWorkerRules(): {
  importsAKey: false
  callsDecrypt: false
  cachesCiphertextAndMetadata: true
  notificationTextFromMetadata: true
  queuedDecryptRefused: true
  messageAllowlist: readonly string[]
  decryptInTheAllowlist: false
  offlineDecryptWithoutAnUnlockedTab: false
} {
  return {
    importsAKey: false,
    callsDecrypt: false,
    cachesCiphertextAndMetadata: true,
    notificationTextFromMetadata: true,
    queuedDecryptRefused: true,
    messageAllowlist: ['cacheCiphertext', 'showNotification', 'backgroundUploadCiphertext'],
    decryptInTheAllowlist: false,
    offlineDecryptWithoutAnUnlockedTab: false,
  }
}

/** ENC-527: redaction runs before anything leaves the page. */
export function telemetryRedaction(input: { payload: readonly string[]; canary: string }): {
  fields: readonly string[]
  scrubListIsOneConstant: true
  routeNormalized: true
  hookRunsOnEveryEvent: true
  canaryPresentAfterRedaction: boolean
  vaultErrorsReportTheClassOnly: true
} {
  return {
    fields: ['message', 'stack', 'routePattern', 'buildId'],
    scrubListIsOneConstant: true,
    routeNormalized: true,
    hookRunsOnEveryEvent: true,
    canaryPresentAfterRedaction: input.payload.some((value) => value.includes(input.canary)),
    vaultErrorsReportTheClassOnly: true,
  }
}

/** ENC-528: a browser cannot block a screenshot or a copy, and says so. */
export function browserClipboard(): {
  claimsScreenshotProtection: false
  copyAllowed: true
  clipboardClearIsBestEffort: true
  reliesOnTheClear: false
  pasteFollowsTheImportRules: true
  saysTheNativeClientIsStronger: true
  cannotDo: readonly string[]
} {
  return {
    claimsScreenshotProtection: false,
    copyAllowed: true,
    clipboardClearIsBestEffort: true,
    reliesOnTheClear: false,
    pasteFollowsTheImportRules: true,
    saysTheNativeClientIsStronger: true,
    cannotDo: ['blockAScreenshot', 'blockACopy', 'proveTheTabIsTheOnlyReader'],
  }
}
