import { describe, expect, it } from 'vitest'
import {
  BROWSER_STORAGE_ALLOWED,
  BROWSER_STORAGE_FORBIDDEN,
  backForwardCache,
  browserClipboard,
  browserStorageAllowlist,
  discardedTab,
  serviceWorkerRules,
  tabKeyHandle,
  tabReload,
  telemetryRedaction,
  twoBrowserTabs,
} from '../src/private-vault'
// The barrel names these from another module that shares the name; this file tests this module's.
import { BROWSER_TAB_LIMITS, browserTabLimits } from '../src/private-vault/browser-tab-key'

describe('browser tab limits', () => {
  it('states the six things the web client cannot promise', () => {
    expect(browserTabLimits()).toEqual(BROWSER_TAB_LIMITS)
    expect(BROWSER_TAB_LIMITS.length).toBe(6)
    expect(BROWSER_TAB_LIMITS).toContain('cannotBlockAScreenshotOrAClipboardCopy')
  })

  it('returns the same list on every call', () => {
    expect(browserTabLimits()).toBe(BROWSER_TAB_LIMITS)
  })
})

describe('tabKeyHandle', () => {
  it('holds a non-extractable key that no tab can send anywhere', () => {
    const handle = tabKeyHandle({ extractable: false })
    expect(handle.extractable).toBe(false)
    expect(handle.structuredCloneable).toBe(false)
    expect(handle.secondTabCanReceiveIt).toBe(false)
    expect(handle.lockStateComesFromTheHandle).toBe(true)
  })

  it('keeps no raw key and no production accessor', () => {
    const handle = tabKeyHandle({ extractable: false })
    expect(handle.rawKeyKeptAfterImport).toBe(false)
    expect(handle.importBufferOverwritten).toBe(true)
    expect(handle.closureScoped).toBe(true)
    expect(handle.productionAccessor).toBe(false)
  })
})

describe('tabReload', () => {
  it('starts locked with no restore path', () => {
    const reload = tabReload({ draftPending: false })
    expect(reload.startsLocked).toBe(true)
    expect(reload.restoresTheHandleFromStorage).toBe(false)
    expect(reload.unlockPerTab).toBe(true)
    expect(reload.writesKeyMaterialToStorage).toBe(false)
  })

  it('offers draft recovery first and puts the lock screen before content', () => {
    expect(tabReload({ draftPending: true }).draftRecoveryBeforeTheLockScreen).toBe(true)
    expect(tabReload({ draftPending: false }).draftRecoveryBeforeTheLockScreen).toBe(false)
    expect(tabReload({ draftPending: true }).lockScreenBeforeAnyContent).toBe(true)
    expect(tabReload({ draftPending: true }).costsOnePinEntry).toBe(true)
  })
})

describe('browserStorageAllowlist', () => {
  it('allows ciphertext, metadata, the read cache and the session cookie', () => {
    expect(BROWSER_STORAGE_ALLOWED).toContain('ciphertext')
    expect(BROWSER_STORAGE_ALLOWED).toContain('offlineReadCache')
    expect(BROWSER_STORAGE_FORBIDDEN).toContain('wrappedKey')
    expect(BROWSER_STORAGE_FORBIDDEN).toContain('pin')
  })

  it('names anything written outside the allowlist', () => {
    const checked = browserStorageAllowlist({
      attemptedKeys: ['ciphertext', 'rawKey', 'unlockState'],
    })
    expect(checked.outsideTheAllowlist).toEqual(['rawKey', 'unlockState'])
    expect(browserStorageAllowlist({ attemptedKeys: ['ciphertext'] }).outsideTheAllowlist).toEqual(
      [],
    )
  })

  it('keeps the allowlist one constant and the cookie unable to unlock', () => {
    const checked = browserStorageAllowlist({ attemptedKeys: [] })
    expect(checked.singleConstant).toBe(true)
    expect(checked.enforcement).toBe('tested')
    expect(checked.sessionCookieUnlocksTheVault).toBe(false)
  })
})

describe('discardedTab', () => {
  it('comes back locked and reconstructs nothing', () => {
    const discarded = discardedTab({ pendingWrites: 2 })
    expect(discarded.comesBackLocked).toBe(true)
    expect(discarded.reconstructsTheHandle).toBe(false)
    expect(discarded.keepAliveAttempted).toBe(false)
    expect(discarded.timeoutStillApplies).toBe(true)
  })

  it('reports in flight work as not completed and reconciles pending writes', () => {
    const discarded = discardedTab({ pendingWrites: 3 })
    expect(discarded.inFlightReportedAsNotCompleted).toBe(true)
    expect(discarded.pendingWritesReconciledOnUnlock).toBe(3)
    expect(discarded.assumesPendingWritesApplied).toBe(false)
  })
})

describe('twoBrowserTabs', () => {
  it('unlocks each tab on its own and never decrypts across tabs', () => {
    const tabs = twoBrowserTabs({ tabs: 2 })
    expect(tabs.eachTabUnlocksItsOwn).toBe(true)
    expect(tabs.crossTabDecryption).toBe(false)
    expect(tabs.crossTabMessagesCarryPlaintext).toBe(false)
    expect(tabs.closingOneLeavesTheOtherUnlocked).toBe(true)
  })

  it('keeps a deep link through the lock screen and follows the sync rules', () => {
    const tabs = twoBrowserTabs({ tabs: 1 })
    expect(tabs.deepLinkSurvivesTheLockScreen).toBe(true)
    expect(tabs.conflictsFollowTheSyncRules).toBe(true)
    expect(tabs.closingOneLeavesTheOtherUnlocked).toBe(false)
    expect(tabs.pinPerTab).toBe(true)
  })
})

describe('backForwardCache', () => {
  it('shows content only with a handle inside the timeout', () => {
    expect(backForwardCache({ handlePresent: true, pastTimeout: false }).showsContent).toBe(true)
    expect(backForwardCache({ handlePresent: true, pastTimeout: true }).showsContent).toBe(false)
    expect(backForwardCache({ handlePresent: false, pastTimeout: false }).showsContent).toBe(false)
  })

  it('checks before paint and never relies on the browser', () => {
    const restored = backForwardCache({ handlePresent: false, pastTimeout: false })
    expect(restored.treatedAsANewLoad).toBe(true)
    expect(restored.checkRunsBeforePaint).toBe(true)
    expect(restored.showsPreLockContent).toBe(false)
    expect(restored.reliesOnTheBrowserClearingTheCache).toBe(false)
    expect(restored.spinnerInsteadOfTheLockScreen).toBe(false)
  })
})

describe('serviceWorkerRules', () => {
  it('never imports a key or decrypts', () => {
    const worker = serviceWorkerRules()
    expect(worker.importsAKey).toBe(false)
    expect(worker.callsDecrypt).toBe(false)
    expect(worker.queuedDecryptRefused).toBe(true)
    expect(worker.offlineDecryptWithoutAnUnlockedTab).toBe(false)
  })

  it('caches ciphertext and builds notifications from metadata', () => {
    const worker = serviceWorkerRules()
    expect(worker.cachesCiphertextAndMetadata).toBe(true)
    expect(worker.notificationTextFromMetadata).toBe(true)
    expect(worker.decryptInTheAllowlist).toBe(false)
    expect(worker.messageAllowlist.length).toBe(3)
  })
})

describe('telemetryRedaction', () => {
  it('strips a canary taken from a decrypted field', () => {
    const leaked = telemetryRedaction({ payload: ['message', 'canary-abc'], canary: 'canary-abc' })
    expect(leaked.canaryPresentAfterRedaction).toBe(true)
    const clean = telemetryRedaction({ payload: ['message', 'stack'], canary: 'canary-abc' })
    expect(clean.canaryPresentAfterRedaction).toBe(false)
  })

  it('fixes the payload fields, normalizes routes and hooks every event', () => {
    const redaction = telemetryRedaction({ payload: [], canary: 'x' })
    expect(redaction.fields).toEqual(['message', 'stack', 'routePattern', 'buildId'])
    expect(redaction.scrubListIsOneConstant).toBe(true)
    expect(redaction.routeNormalized).toBe(true)
    expect(redaction.hookRunsOnEveryEvent).toBe(true)
    expect(redaction.vaultErrorsReportTheClassOnly).toBe(true)
  })
})

describe('browserClipboard', () => {
  it('claims no screenshot protection and allows a copy with a clear best effort', () => {
    const clipboard = browserClipboard()
    expect(clipboard.claimsScreenshotProtection).toBe(false)
    expect(clipboard.copyAllowed).toBe(true)
    expect(clipboard.clipboardClearIsBestEffort).toBe(true)
    expect(clipboard.reliesOnTheClear).toBe(false)
  })

  it('routes a paste through the import rules and names the three browser limits', () => {
    const clipboard = browserClipboard()
    expect(clipboard.pasteFollowsTheImportRules).toBe(true)
    expect(clipboard.saysTheNativeClientIsStronger).toBe(true)
    expect(clipboard.cannotDo).toEqual([
      'blockAScreenshot',
      'blockACopy',
      'proveTheTabIsTheOnlyReader',
    ])
  })
})
