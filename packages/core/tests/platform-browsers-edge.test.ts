import { describe, expect, it } from 'vitest'
import {
  BETA_SEASON_PLATFORMS,
  BROWSER_ENGINES,
  ENGINE_DURABILITY_VERIFIED_PER_VERSION,
  autoUpdatesContinuous,
  betaFinding,
  betaWorkaroundAllowed,
  breakingChangeMitigation,
  degradationGate,
  engineRecord,
  evictionFeedsRecovery,
  firefoxBugRepro,
  firefoxEsrDocumented,
  inAppBrowserOffersOpenInBrowser,
  knownBadWebview,
  manifestPolicyTracked,
  matrixEntry,
  pwaExtensionCoexistence,
  retiredVersionLeavesNote,
  safariVersionFollowsOs,
  storageAccessPlan,
  storageTestedPerEngine,
  technologyPreviewFeedsWatch,
  trackingProtectionTestedPerRelease,
  webkitQuirkWithWorkaround,
} from '../src/platform-browsers-edge'

describe('Firefox behaviors (PLAT-843)', () => {
  it('records engine differences instead of assuming parity (rule 1)', () => {
    expect(BROWSER_ENGINES).toEqual(['chromium', 'gecko', 'webkit'])
    expect(engineRecord('gecko')).toEqual({
      engine: 'gecko',
      storageQuota: 'recorded',
      serviceWorker: 'recorded',
      media: 'recorded',
    })
  })

  it('tests tracking protection each release and keeps Firefox repros (rules 2 and 3)', () => {
    expect(trackingProtectionTestedPerRelease()).toBe(true)
    expect(firefoxBugRepro('gh-42')).toEqual({ engine: 'gecko', repro: 'gh-42' })
  })

  it('documents the ESR channel separately (rule 4)', () => {
    expect(firefoxEsrDocumented()).toBe(true)
  })
})

describe('Safari and WebKit (PLAT-844)', () => {
  it('ties Safari support to the OS version (rule 2)', () => {
    expect(safariVersionFollowsOs()).toBe(true)
  })

  it('records a WebKit quirk with its workaround (rule 3)', () => {
    expect(webkitQuirkWithWorkaround('sticky header jump', 'transform wrapper')).toEqual({
      quirk: 'sticky header jump',
      workaround: 'transform wrapper',
    })
  })

  it('feeds Technology Preview into the compatibility watch (rule 4)', () => {
    expect(technologyPreviewFeedsWatch()).toBe(true)
  })
})

describe('In-app browsers and webviews (PLAT-845)', () => {
  it('offers the open-in-browser path (rule 1)', () => {
    expect(inAppBrowserOffersOpenInBrowser()).toBe(true)
  })

  it('gates degraded behavior on feature detection, never a user agent (rule 2)', () => {
    expect(degradationGate(true)).toBe('full')
    expect(degradationGate(false)).toBe('degraded')
  })

  it('blocks a known-bad webview with an explanation (rule 4)', () => {
    expect(knownBadWebview('17.0', 'storage cleared on resume')).toEqual({
      blocked: true,
      explanation: '17.0: storage cleared on resume',
    })
  })
})

describe('Storage engine differences (PLAT-846)', () => {
  it('keeps durability unverified per version and tests every engine (rules 2 and 3)', () => {
    expect(ENGINE_DURABILITY_VERIFIED_PER_VERSION).toBe(false)
    expect(storageTestedPerEngine()).toEqual(BROWSER_ENGINES)
  })

  it('feeds eviction behavior into recovery (rule 4)', () => {
    expect(evictionFeedsRecovery()).toBe(true)
  })
})

describe('PWA and extension coexistence (PLAT-848)', () => {
  it('dedupes, documents link ownership, shares storage and avoids double prompts', () => {
    expect(pwaExtensionCoexistence('pwa')).toEqual({
      dedupeNotifications: true,
      deepLinkOwner: 'pwa',
      sharedStorageBoundaries: true,
      avoidDoublePrompts: true,
    })
  })
})

describe('Browser test matrix (PLAT-849)', () => {
  it('pins infrastructure per channel entry (rule 2)', () => {
    expect(matrixEntry('beta')).toEqual({ channel: 'beta', infraVersionPinned: true })
  })

  it('retires a version with a note (rule 4)', () => {
    expect(retiredVersionLeavesNote('Safari 16', 'below the OS support window')).toEqual({
      version: 'Safari 16',
      note: 'below the OS support window',
    })
  })
})

describe('Browser auto-update (PLAT-501)', () => {
  it('assumes continuous updates and mitigates breakage in the web layer (rules 1 and 2)', () => {
    expect(autoUpdatesContinuous()).toBe(true)
    expect(breakingChangeMitigation()).toBe('web-layer')
  })

  it('tracks manifest policy changes (rule 3)', () => {
    expect(manifestPolicyTracked()).toBe(true)
  })
})

describe('OS beta watch (PLAT-505)', () => {
  it('covers the four platforms in a beta season (rule 1)', () => {
    expect(BETA_SEASON_PLATFORMS).toEqual(['ios', 'macos', 'windows', 'android'])
  })

  it('links an upstream report for a beta-only failure (rule 2)', () => {
    expect(betaFinding('ios', 'FB123', null)).toEqual({
      platform: 'ios',
      upstreamReport: 'FB123',
      revertPlan: null,
    })
  })

  it('allows a beta workaround only with a revert plan (rule 3)', () => {
    expect(betaWorkaroundAllowed('drop the beta-only branch')).toBe(true)
    expect(betaWorkaroundAllowed(null)).toBe(false)
    expect(betaWorkaroundAllowed('   ')).toBe(false)
  })
})

describe('Third-party storage blocking (PLAT-791)', () => {
  it('never depends on third-party storage and logs blocking (rules 1 and 4)', () => {
    expect(storageAccessPlan(false, false)).toEqual({
      thirdPartyDependency: false,
      guidance: true,
      requestStorageAccess: false,
      logBlocking: true,
    })
  })

  it('requests storage access only when embedded and after a gesture (rule 3)', () => {
    expect(storageAccessPlan(true, true).requestStorageAccess).toBe(true)
    expect(storageAccessPlan(true, false).requestStorageAccess).toBe(false)
  })
})
