/**
 * What an unlocked vault holds in memory (spec 27.31, ENC-300..309).
 *
 * The vault key is unwrapped only while the vault is unlocked, plaintext lives
 * in a small capped cache, and the index holds terms rather than text. Relock
 * clears the key before anything else. The rest of this module is the honest
 * half: what clearing cannot reach, what a crash dump or a swapped page may
 * still hold, and which other software on the device can read what the app
 * holds. Nothing here allocates, locks or wipes: callers supply the counts,
 * the platform and the build kind.
 */

export const CACHE_MAX_RECORDS = 20
export const CACHE_MAX_BYTES = 8 * 1024 * 1024
export const IDLE_RELOCK_NATIVE_MS = 5 * 60 * 1000
export const IDLE_RELOCK_BROWSER_MS = 15 * 60 * 1000
export const BACKGROUND_RELOCK_MS = 60 * 1000
export const MAX_UNLOCKED_MS = 12 * 60 * 60 * 1000

export const MEMORY_LIMITS = [
  'plaintextIsAvailableToAnythingThatCanReadTheProcessWhileUnlocked',
  'clearingCannotReachCopiesMadeByTheRuntimeALibraryOrTheSystem',
  'aCompromisedDeviceWhileUnlockedIsACompromiseOfTheContent',
  'theRelockTimersReduceTheWindowAndDoNotRemoveIt',
  'theLimitsSitBesideTheProtectionsAndAreReadTogether',
] as const

export function memoryLimits(): readonly string[] {
  return MEMORY_LIMITS
}

/** ENC-300: the key, the open record and its cache, and terms rather than text. */
export function memoryHolds(input: { recordsCached: number; bytesCached: number }): {
  keyUnwrappedOnlyWhileUnlocked: true
  cacheMaxRecords: number
  cacheMaxBytes: number
  withinCap: boolean
  indexHoldsTermsOnly: true
  fullRecordListInMemory: false
  attachmentsStreamed: true
} {
  return {
    keyUnwrappedOnlyWhileUnlocked: true,
    cacheMaxRecords: CACHE_MAX_RECORDS,
    cacheMaxBytes: CACHE_MAX_BYTES,
    withinCap: input.recordsCached <= CACHE_MAX_RECORDS && input.bytesCached <= CACHE_MAX_BYTES,
    indexHoldsTermsOnly: true,
    fullRecordListInMemory: false,
    attachmentsStreamed: true,
  }
}

/** ENC-301: idle, background and a hard maximum, with the key cleared first. */
export function unlockWindow(input: { platform: 'native' | 'browser' }): {
  idleMs: number
  backgroundMs: number | null
  maxUnlockedMs: number
  anyInteractionResetsIdle: true
} {
  return {
    idleMs: input.platform === 'native' ? IDLE_RELOCK_NATIVE_MS : IDLE_RELOCK_BROWSER_MS,
    backgroundMs: input.platform === 'native' ? BACKGROUND_RELOCK_MS : null,
    maxUnlockedMs: MAX_UNLOCKED_MS,
    anyInteractionResetsIdle: true,
  }
}

/** ENC-301: relock clears the key, then the cache, then the index terms. */
export function relock(input: { saveInFlight: boolean }): {
  order: readonly string[]
  clearsKeyFirst: true
  interruptedSaveIsCompleteOrAbsent: boolean
  halfWrittenRecord: false
} {
  return {
    order: ['key', 'plaintextCache', 'indexTerms'],
    clearsKeyFirst: true,
    interruptedSaveIsCompleteOrAbsent: input.saveInFlight,
    halfWrittenRecord: false,
  }
}

/** ENC-302: buffers are overwritten and the claim says exactly what that is worth. */
export function clearClaim(input: { debugBuild: boolean }): {
  overwrittenWithZeros: true
  claim: 'clearedOnRelockInTheAppsOwnBuffers' | 'debugBuildReducedClaim'
  copiesElsewhereMaySurvive: true
  claimsRemovedFromMemory: false
  debugBadge: boolean
} {
  return {
    overwrittenWithZeros: true,
    claim: input.debugBuild ? 'debugBuildReducedClaim' : 'clearedOnRelockInTheAppsOwnBuffers',
    copiesElsewhereMaySurvive: true,
    claimsRemovedFromMemory: false,
    debugBadge: input.debugBuild,
  }
}

/** ENC-303: crash reporting is opt in and structured, and swap is out of reach. */
export function crashDump(input: { reportingOn: boolean }): {
  optIn: true
  structuredRecord: true
  schemaHasPlaintextField: false
  asksPlatformToExcludeKeyPages: true
  controlsSwapOrHibernation: false
  platformRisks: readonly string[]
  disablingReportingDisablesPlatformDumps: false
} {
  return {
    optIn: true,
    structuredRecord: true,
    schemaHasPlaintextField: false,
    asksPlatformToExcludeKeyPages: true,
    controlsSwapOrHibernation: false,
    platformRisks: ['crashDump', 'swap', 'hibernation'],
    disablingReportingDisablesPlatformDumps: false,
  }
}

/** ENC-304: a tab holds the key while unlocked and states its weaker position. */
export function browserTab(input: { scriptingExtensionDetected: boolean }): {
  keyInTabMemory: true
  clearsOnRelock: true
  clearsOnClose: true
  clearsOnNavigateAway: true
  warnsOnceAboutExtension: boolean
  plaintextInLocalStorage: false
  plaintextInCache: false
  restoreTabsAndStayUnlocked: false
} {
  return {
    keyInTabMemory: true,
    clearsOnRelock: true,
    clearsOnClose: true,
    clearsOnNavigateAway: true,
    warnsOnceAboutExtension: input.scriptingExtensionDetected,
    plaintextInLocalStorage: false,
    plaintextInCache: false,
    restoreTabsAndStayUnlocked: false,
  }
}

/** ENC-305: the native build keeps the key in its own process, not in the key store. */
export function nativeApp(): {
  keyInAppProcess: true
  keyInWebView: false
  keyInPlatformKeyStore: false
  blocksScreenshotsWhereAllowed: true
  releaseBuildDebuggable: false
  warnsOnceOnRootedDevice: true
  refusesOnRootedDevice: false
} {
  return {
    keyInAppProcess: true,
    keyInWebView: false,
    keyInPlatformKeyStore: false,
    blocksScreenshotsWhereAllowed: true,
    releaseBuildDebuggable: false,
    warnsOnceOnRootedDevice: true,
    refusesOnRootedDevice: false,
  }
}

/** ENC-306: the index and the chain hold derived values and no key. */
export function indexAndChain(): {
  indexHoldsTermsAndIds: true
  indexHoldsKey: false
  chainHoldsHashesAndSequence: true
  chainHoldsKey: false
  writtenToDiskEncrypted: true
  searchIsAMomentOfExposure: true
} {
  return {
    indexHoldsTermsAndIds: true,
    indexHoldsKey: false,
    chainHoldsHashesAndSequence: true,
    chainHoldsKey: false,
    writtenToDiskEncrypted: true,
    searchIsAMomentOfExposure: true,
  }
}

/** ENC-307: a development build says so everywhere it matters. */
export function debugBuild(input: {
  pointsAtProduction: boolean
  confirmationNamesEnvironment: boolean
}): {
  badgeOnEveryScreen: true
  memoryClaimReduced: true
  logsMayHoldRecordIds: true
  logsHoldContent: false
  productionAllowed: boolean
  buildIdInSecurityPage: true
  submitsCrashReports: false
} {
  return {
    badgeOnEveryScreen: true,
    memoryClaimReduced: true,
    logsMayHoldRecordIds: true,
    logsHoldContent: false,
    productionAllowed: input.pointsAtProduction && input.confirmationNamesEnvironment,
    buildIdInSecurityPage: true,
    submitsCrashReports: false,
  }
}

/** ENC-308: the other software that can read what the app holds. */
export function otherSoftware(input: { copied: boolean }): {
  inputMethodsReadTyping: true
  clipboardLeavesTheVault: boolean
  accessibilitySeesTheScreen: true
  vaultFieldsOptOutOfAutofill: true
  remoteSupportSeesTheScreen: true
} {
  return {
    inputMethodsReadTyping: true,
    clipboardLeavesTheVault: input.copied,
    accessibilitySeesTheScreen: true,
    vaultFieldsOptOutOfAutofill: true,
    remoteSupportSeesTheScreen: true,
  }
}
