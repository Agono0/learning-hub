import { describe, expect, it } from 'vitest'
import {
  PWA_MANIFEST,
  SECRET_CLIPBOARD_CLEAR_MS,
  blockedPageShames,
  cliForksDataModel,
  extensionBlockingMechanism,
  extensionRecordsHistory,
  fileSystemAccessRequired,
  focusPresentationBlocksSession,
  installAffordanceMaxPerDevice,
  midSessionUpdateEnforcesBeforeSync,
  offlineActionOutcome,
  pushSubscriptionSyncs,
  sessionOnlyBanner,
  staleRulesAfterSessionEnd,
  storeUploadSource,
  swCachesAuthenticatedData,
  swRegisters,
  swUpdateSurface,
  unpairedExtensionState,
  unreachableShellMode,
  unsubscribeRemoves,
  wakeLockOutsideSession,
} from '../src/platform-web-ext'

describe('pwa', () => {
  it('ships honest manifest fields and prompts at most once (PLAT-080)', () => {
    expect(PWA_MANIFEST.name).toBe('Learning HUB')
    expect(PWA_MANIFEST.display).toBe('standalone')
    expect(PWA_MANIFEST.iconSizes).toEqual([192, 512])
    expect(installAffordanceMaxPerDevice()).toBe(1)
  })

  it('registers the worker in production only and never caches auth data (PLAT-081)', () => {
    expect(swRegisters(true)).toBe(false)
    expect(swRegisters(false)).toBe(true)
    expect(swUpdateSurface()).toBe('reload-toast')
    expect(swCachesAuthenticatedData()).toBe(false)
  })

  it('queues network actions offline with a clear state (PLAT-082 rule 3)', () => {
    expect(offlineActionOutcome()).toBe('queue-or-clear-offline-state')
  })

  it('keeps push subscriptions device-local and removes both sides on unsubscribe (PLAT-083)', () => {
    expect(pushSubscriptionSyncs()).toBe(false)
    expect(unsubscribeRemoves()).toEqual(['server-record', 'browser-subscription'])
  })

  it('never blocks sessions on presentation and holds no stray wake lock (PLAT-084)', () => {
    expect(focusPresentationBlocksSession()).toBe(false)
    expect(wakeLockOutsideSession()).toBe(false)
  })

  it('banners session-only mode and bounds secret clipboard lifetime (PLAT-085, PLAT-086)', () => {
    expect(sessionOnlyBanner()).toBe('persistent-with-persistence-path')
    expect(SECRET_CLIPBOARD_CLEAR_MS).toBe(60000)
    expect(fileSystemAccessRequired()).toBe(false)
  })
})

describe('extension and cli', () => {
  it('blocks via declarativeNetRequest and never scrapes or records (PLAT-100, PLAT-101)', () => {
    expect(extensionBlockingMechanism()).toBe('declarative-net-request')
    expect(unpairedExtensionState()).toBe('pairing-state')
    expect(extensionRecordsHistory()).toBe(false)
    expect(staleRulesAfterSessionEnd()).toBe(false)
    expect(blockedPageShames()).toBe(false)
  })

  it('degrades passively when the shell is unreachable (PLAT-102)', () => {
    expect(unreachableShellMode()).toBe('passive-no-new-blocks')
    expect(midSessionUpdateEnforcesBeforeSync()).toBe(false)
  })

  it('ships store builds from CI and never forks the data model (PLAT-103, PLAT-104)', () => {
    expect(storeUploadSource()).toBe('ci-artifacts')
    expect(cliForksDataModel()).toBe(false)
  })
})
