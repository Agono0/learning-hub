import { describe, expect, it } from 'vitest'
import {
  INSTALL_PROMPT_DISMISS_DAYS,
  INSTALL_PROMPT_MIN_VISITS,
  criticalUpdateSurface,
  evictionRecovery,
  forcedReloadMidEdit,
  installPromptAllowed,
  installPromptBlocksContent,
  noBackgroundSyncFallback,
  offlineNetworkFeature,
  offlinePageLocalized,
  outOfScopeLinkTarget,
  periodicSyncAssumed,
  postEvictionPretendsData,
  uninstallDeletesServerData,
  windowControlsOverlayRequired,
} from '../src/platform-pwa-edge'

describe('install prompts', () => {
  it('waits for engagement and honors dismissal (PLAT-674)', () => {
    expect(INSTALL_PROMPT_MIN_VISITS).toBe(3)
    expect(INSTALL_PROMPT_DISMISS_DAYS).toBe(90)
    expect(installPromptAllowed(2, null, false)).toBe(false)
    expect(installPromptAllowed(3, null, false)).toBe(true)
    expect(installPromptAllowed(5, 30, false)).toBe(false)
    expect(installPromptAllowed(5, 90, false)).toBe(true)
    expect(installPromptAllowed(5, null, true)).toBe(false)
    expect(installPromptBlocksContent()).toBe(false)
  })
})

describe('offline and eviction', () => {
  it('shows unavailable states and a localized offline page (PLAT-675)', () => {
    expect(offlineNetworkFeature()).toBe('unavailable-state')
    expect(offlinePageLocalized()).toBe(true)
  })

  it('recovers from eviction honestly (PLAT-676)', () => {
    expect(postEvictionPretendsData()).toBe(false)
    expect(evictionRecovery()).toEqual(['re-authenticate', 're-sync'])
  })
})

describe('updates, routing and background', () => {
  it('never force-reloads mid-edit and prompts for critical updates (PLAT-677)', () => {
    expect(forcedReloadMidEdit()).toBe(false)
    expect(criticalUpdateSurface()).toBe('update-now-prompt')
  })

  it('routes out-of-scope links to tabs with overlay as enhancement (PLAT-678, PLAT-679)', () => {
    expect(outOfScopeLinkTarget()).toBe('browser-tab')
    expect(windowControlsOverlayRequired()).toBe(false)
  })

  it('keeps uninstall honest and periodic sync optional (PLAT-680, PLAT-681)', () => {
    expect(uninstallDeletesServerData()).toBe(false)
    expect(periodicSyncAssumed()).toBe(false)
    expect(noBackgroundSyncFallback()).toBe('sync-on-next-open')
  })
})
