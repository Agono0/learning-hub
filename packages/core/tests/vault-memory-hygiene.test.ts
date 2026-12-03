import { describe, expect, it } from 'vitest'
import {
  BACKGROUND_RELOCK_MS,
  CACHE_MAX_BYTES,
  CACHE_MAX_RECORDS,
  IDLE_RELOCK_BROWSER_MS,
  IDLE_RELOCK_NATIVE_MS,
  MAX_UNLOCKED_MS,
  MEMORY_LIMITS,
  browserTab,
  clearClaim,
  crashDump,
  debugBuild,
  indexAndChain,
  memoryHolds,
  memoryLimits,
  nativeApp,
  otherSoftware,
  relock,
  unlockWindow,
} from '../src/private-vault'

const MIB = 1024 * 1024

describe('memory limits', () => {
  it('states the five things memory hygiene cannot guarantee', () => {
    expect(memoryLimits()).toEqual(MEMORY_LIMITS)
    expect(MEMORY_LIMITS.length).toBe(5)
    expect(MEMORY_LIMITS).toContain('theRelockTimersReduceTheWindowAndDoNotRemoveIt')
  })

  it('returns the same list on every call', () => {
    expect(memoryLimits()).toBe(MEMORY_LIMITS)
  })
})

describe('memoryHolds', () => {
  it('caps the cache at twenty records or eight mebibytes', () => {
    expect(CACHE_MAX_RECORDS).toBe(20)
    expect(CACHE_MAX_BYTES).toBe(8 * MIB)
    expect(memoryHolds({ recordsCached: 20, bytesCached: 8 * MIB }).withinCap).toBe(true)
    expect(memoryHolds({ recordsCached: 21, bytesCached: 1 }).withinCap).toBe(false)
    expect(memoryHolds({ recordsCached: 1, bytesCached: 8 * MIB + 1 }).withinCap).toBe(false)
  })

  it('keeps the index to terms and streams attachments', () => {
    const holds = memoryHolds({ recordsCached: 2, bytesCached: 1024 })
    expect(holds.indexHoldsTermsOnly).toBe(true)
    expect(holds.fullRecordListInMemory).toBe(false)
    expect(holds.attachmentsStreamed).toBe(true)
    expect(holds.keyUnwrappedOnlyWhileUnlocked).toBe(true)
  })
})

describe('unlockWindow', () => {
  it('uses five idle minutes on native and fifteen in a browser', () => {
    expect(IDLE_RELOCK_NATIVE_MS).toBe(5 * 60 * 1000)
    expect(IDLE_RELOCK_BROWSER_MS).toBe(15 * 60 * 1000)
    expect(unlockWindow({ platform: 'native' }).idleMs).toBe(5 * 60 * 1000)
    expect(unlockWindow({ platform: 'browser' }).idleMs).toBe(15 * 60 * 1000)
  })

  it('relocks a backgrounded native app after sixty seconds and a tab has no background rule', () => {
    expect(unlockWindow({ platform: 'native' }).backgroundMs).toBe(BACKGROUND_RELOCK_MS)
    expect(BACKGROUND_RELOCK_MS).toBe(60 * 1000)
    expect(unlockWindow({ platform: 'browser' }).backgroundMs).toBeNull()
  })

  it('holds a hard twelve hour maximum', () => {
    expect(MAX_UNLOCKED_MS).toBe(12 * 60 * 60 * 1000)
    expect(unlockWindow({ platform: 'browser' }).maxUnlockedMs).toBe(MAX_UNLOCKED_MS)
  })
})

describe('relock', () => {
  it('clears the key before the cache and the index terms', () => {
    const cleared = relock({ saveInFlight: false })
    expect(cleared.order).toEqual(['key', 'plaintextCache', 'indexTerms'])
    expect(cleared.clearsKeyFirst).toBe(true)
  })

  it('never leaves a half written record', () => {
    expect(relock({ saveInFlight: true }).interruptedSaveIsCompleteOrAbsent).toBe(true)
    expect(relock({ saveInFlight: true }).halfWrittenRecord).toBe(false)
  })
})

describe('clearClaim', () => {
  it('claims only what it does and never says removed from memory', () => {
    const claim = clearClaim({ debugBuild: false })
    expect(claim.overwrittenWithZeros).toBe(true)
    expect(claim.claim).toBe('clearedOnRelockInTheAppsOwnBuffers')
    expect(claim.claimsRemovedFromMemory).toBe(false)
    expect(claim.copiesElsewhereMaySurvive).toBe(true)
  })

  it('reduces the claim in a debug build and shows the badge', () => {
    const claim = clearClaim({ debugBuild: true })
    expect(claim.claim).toBe('debugBuildReducedClaim')
    expect(claim.debugBadge).toBe(true)
  })
})

describe('crashDump', () => {
  it('is opt in, structured, and has no field for plaintext', () => {
    const dump = crashDump({ reportingOn: true })
    expect(dump.optIn).toBe(true)
    expect(dump.structuredRecord).toBe(true)
    expect(dump.schemaHasPlaintextField).toBe(false)
  })

  it('asks the platform to leave key pages out and admits it cannot control swap', () => {
    const dump = crashDump({ reportingOn: false })
    expect(dump.asksPlatformToExcludeKeyPages).toBe(true)
    expect(dump.controlsSwapOrHibernation).toBe(false)
    expect(dump.platformRisks).toEqual(['crashDump', 'swap', 'hibernation'])
    expect(dump.disablingReportingDisablesPlatformDumps).toBe(false)
  })
})

describe('browserTab', () => {
  it('clears the key on relock, on close and on navigating away', () => {
    const tab = browserTab({ scriptingExtensionDetected: false })
    expect(tab.keyInTabMemory).toBe(true)
    expect(tab.clearsOnRelock).toBe(true)
    expect(tab.clearsOnClose).toBe(true)
    expect(tab.clearsOnNavigateAway).toBe(true)
  })

  it('keeps no plaintext in local storage or the cache and offers no restore-and-stay-unlocked', () => {
    const tab = browserTab({ scriptingExtensionDetected: false })
    expect(tab.plaintextInLocalStorage).toBe(false)
    expect(tab.plaintextInCache).toBe(false)
    expect(tab.restoreTabsAndStayUnlocked).toBe(false)
  })

  it('warns once when it sees an extension that can script the page', () => {
    expect(browserTab({ scriptingExtensionDetected: true }).warnsOnceAboutExtension).toBe(true)
    expect(browserTab({ scriptingExtensionDetected: false }).warnsOnceAboutExtension).toBe(false)
  })
})

describe('nativeApp', () => {
  it('keeps the key in its own process and not in the key store', () => {
    const app = nativeApp()
    expect(app.keyInAppProcess).toBe(true)
    expect(app.keyInWebView).toBe(false)
    expect(app.keyInPlatformKeyStore).toBe(false)
  })

  it('ships a release build that is not debuggable and warns once on a rooted device', () => {
    const app = nativeApp()
    expect(app.releaseBuildDebuggable).toBe(false)
    expect(app.warnsOnceOnRootedDevice).toBe(true)
    expect(app.refusesOnRootedDevice).toBe(false)
    expect(app.blocksScreenshotsWhereAllowed).toBe(true)
  })
})

describe('indexAndChain', () => {
  it('holds terms and hashes and no key', () => {
    const both = indexAndChain()
    expect(both.indexHoldsTermsAndIds).toBe(true)
    expect(both.indexHoldsKey).toBe(false)
    expect(both.chainHoldsHashesAndSequence).toBe(true)
    expect(both.chainHoldsKey).toBe(false)
  })

  it('encrypts both at rest and admits a search is a moment of exposure', () => {
    const both = indexAndChain()
    expect(both.writtenToDiskEncrypted).toBe(true)
    expect(both.searchIsAMomentOfExposure).toBe(true)
  })
})

describe('debugBuild', () => {
  it('carries the badge, reduces the claim and never submits crash reports', () => {
    const build = debugBuild({ pointsAtProduction: false, confirmationNamesEnvironment: false })
    expect(build.badgeOnEveryScreen).toBe(true)
    expect(build.memoryClaimReduced).toBe(true)
    expect(build.submitsCrashReports).toBe(false)
    expect(build.logsHoldContent).toBe(false)
    expect(build.logsMayHoldRecordIds).toBe(true)
  })

  it('needs both the flag and a confirmation naming the environment to touch production', () => {
    const both = debugBuild({ pointsAtProduction: true, confirmationNamesEnvironment: true })
    const flagOnly = debugBuild({ pointsAtProduction: true, confirmationNamesEnvironment: false })
    expect(flagOnly.productionAllowed).toBe(false)
    expect(both.productionAllowed).toBe(true)
  })
})

describe('otherSoftware', () => {
  it('admits what the keyboard, the screen reader and a support tool can see', () => {
    const other = otherSoftware({ copied: false })
    expect(other.inputMethodsReadTyping).toBe(true)
    expect(other.accessibilitySeesTheScreen).toBe(true)
    expect(other.remoteSupportSeesTheScreen).toBe(true)
    expect(other.vaultFieldsOptOutOfAutofill).toBe(true)
  })

  it('marks a copy as leaving the vault', () => {
    expect(otherSoftware({ copied: true }).clipboardLeavesTheVault).toBe(true)
    expect(otherSoftware({ copied: false }).clipboardLeavesTheVault).toBe(false)
  })
})
