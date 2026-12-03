import { describe, expect, it } from 'vitest'
import {
  IOS_MINIMUM_VERSION,
  IOS_REGRESSION_TRIAGE_DAYS,
  IOS_UNSUPPORTED_NOTIFICATION_FEATURES,
  IPAD_DELTA_AREAS,
  backgroundRefreshPromise,
  betaFindingEscalates,
  capabilityEnvelope,
  deprecatedRemovalNeedsPlan,
  focusFilteredCountsAsIgnored,
  gmVerifiedBeforeRelease,
  hapticsOptOutKey,
  hapticsStyleNamesShared,
  idiomBranchAllowed,
  iosAdoptionDecision,
  iosBetaFinding,
  iosHapticStyleMapped,
  iosInstallable,
  iosNotificationFeatureState,
  iosNotificationRecovery,
  iosPointReleaseRecord,
  ipadLocalNetworkMatchesIos,
  ipadMultitaskingPreservesState,
  ipadPointerUsesSharedRules,
  layoutDriver,
  lockdownPlan,
  lockdownStateChangeRevalidates,
  phoneWidthAssumptionAllowed,
  privateApiAllowed,
  shareExtensionHandoff,
  shareExtensionRecoversCrash,
  supportDocsUpdatedPerRelease,
  syncCompatibilityWindow,
  testFlightExpiryIsSeparate,
  unavailableCapabilityOutcome,
  versionGateAllowed,
} from '../src/platform-ios-edge'

describe('iOS version support (PLAT-191)', () => {
  it('installs from the minimum version up (rule 1)', () => {
    expect(IOS_MINIMUM_VERSION).toBe(16)
    expect(iosInstallable(16)).toBe(true)
    expect(iosInstallable(18)).toBe(true)
    expect(iosInstallable(15)).toBe(false)
  })

  it('never gates on a version where capability detection exists (rule 2)', () => {
    expect(versionGateAllowed()).toBe(false)
  })

  it('keeps TestFlight expiry separate from version support (rule 4)', () => {
    expect(testFlightExpiryIsSeparate()).toBe(true)
  })
})

describe('iPadOS versus iOS (PLAT-453)', () => {
  it('records the delta areas (rule 1)', () => {
    expect(IPAD_DELTA_AREAS).toEqual(['multitasking', 'pointer', 'stage-manager'])
  })

  it('drives layout from size classes and forbids silent idiom branching (rules 2 and 4)', () => {
    expect(layoutDriver()).toBe('size-class')
    expect(idiomBranchAllowed(true)).toBe(true)
    expect(idiomBranchAllowed(false)).toBe(false)
  })

  it('keeps local network behavior identical to iOS (rule 2)', () => {
    expect(ipadLocalNetworkMatchesIos()).toBe(true)
  })
})

describe('iOS point releases (PLAT-819)', () => {
  it('records a behavior change per version (rule 2)', () => {
    expect(iosPointReleaseRecord('17.4')).toEqual({ version: '17.4', behaviorRecorded: true })
  })
})

describe('iOS version adoption (PLAT-820)', () => {
  it('adopts a new capability only with a decision and a gated rollout (rules 1 and 3)', () => {
    expect(iosAdoptionDecision('live activities', false)).toEqual({
      capability: 'live activities',
      adopted: false,
      gatedRollout: true,
    })
  })

  it('triages regressions inside a bound (rule 4)', () => {
    expect(IOS_REGRESSION_TRIAGE_DAYS).toBe(14)
  })
})

describe('iOS upgrade waves (PLAT-822)', () => {
  it('keeps mixed versions syncing and support docs current (rules 1 and 4)', () => {
    expect(syncCompatibilityWindow()).toBe('mixed-versions-supported')
    expect(supportDocsUpdatedPerRelease()).toBe(true)
  })
})

describe('iOS beta protocol (PLAT-823)', () => {
  it('records the build and escalates a ship blocker (rules 2 and 3)', () => {
    expect(iosBetaFinding('21A100', true)).toEqual({ build: '21A100', shipBlocking: true })
    expect(betaFindingEscalates(iosBetaFinding('21A100', true))).toBe(true)
    expect(betaFindingEscalates(iosBetaFinding('21A100', false))).toBe(false)
  })

  it('verifies GM before release day (rule 4)', () => {
    expect(gmVerifiedBeforeRelease()).toBe(true)
  })
})

describe('iOS deprecated API removal (PLAT-824)', () => {
  it('needs a plan when sync or discovery is touched and forbids private APIs (rules 2, 3)', () => {
    expect(deprecatedRemovalNeedsPlan(true)).toBe(true)
    expect(deprecatedRemovalNeedsPlan(false)).toBe(false)
    expect(privateApiAllowed()).toBe(false)
  })
})

describe('iOS capability envelope (PLAT-874)', () => {
  it('reports the real state and never hardcodes device lists (rules 1 and 4)', () => {
    expect(capabilityEnvelope('bluetooth', false)).toEqual({
      capability: 'bluetooth',
      available: false,
      perDeviceListsHardcoded: false,
    })
  })

  it('hides or explains an unavailable capability (rule 2)', () => {
    expect(unavailableCapabilityOutcome()).toBe('hidden-or-explained')
  })
})

describe('Lockdown Mode (PLAT-875)', () => {
  it('narrows affected features and explains calmly (rules 1 and 3)', () => {
    expect(lockdownPlan(true, ['local-sync', 'widgets'])).toEqual({
      detected: true,
      degradedFeatures: ['local-sync', 'widgets'],
      explainsWithoutAlarming: true,
    })
    expect(lockdownPlan(false, ['local-sync']).degradedFeatures).toEqual([])
  })

  it('revalidates on a state change (rule 4)', () => {
    expect(lockdownStateChangeRevalidates()).toBe(true)
  })
})

describe('iOS background limits (PLAT-876)', () => {
  it('promises no fixed refresh cadence (rule 3)', () => {
    expect(backgroundRefreshPromise()).toBe('no-fixed-cadence')
  })
})

describe('iOS share extension (PLAT-877)', () => {
  it('hands a large share to the host and recovers a crash (rules 1 to 3)', () => {
    expect(shareExtensionHandoff(1_000, 2_000)).toBe('process-in-extension')
    expect(shareExtensionHandoff(4_000, 2_000)).toBe('hand-off-to-host')
    expect(shareExtensionRecoversCrash()).toBe(true)
  })
})

describe('iOS haptics (PLAT-021)', () => {
  it('sends style names only, shares styles and the opt-out (rules 2 to 4)', () => {
    expect(hapticsStyleNamesShared()).toBe(true)
    expect(iosHapticStyleMapped('success')).toBe(true)
    expect(hapticsOptOutKey()).toBe('user_settings.haptics_enabled')
  })
})

describe('iOS notifications (PLAT-022)', () => {
  it('marks provisional and time-sensitive unsupported rather than guessing (rule 2)', () => {
    expect(IOS_UNSUPPORTED_NOTIFICATION_FEATURES).toEqual(['provisional', 'time-sensitive'])
    expect(iosNotificationFeatureState('provisional')).toBe('unsupported')
    expect(iosNotificationFeatureState('alerts')).toBe('supported')
  })

  it('recovers a denial through the iOS settings link (rule 4)', () => {
    expect(iosNotificationRecovery(true)).toBe('ios-settings-deep-link')
    expect(iosNotificationRecovery(false)).toBe('none')
  })
})

describe('Focus sessions on iOS (PLAT-880)', () => {
  it('never counts a focus-filtered notification as ignored (rule 3)', () => {
    expect(focusFilteredCountsAsIgnored()).toBe(false)
  })
})

describe('iPad and large screens (PLAT-881)', () => {
  it('preserves state, shares pointer rules and refuses phone-width assumptions (rules 1 to 3)', () => {
    expect(ipadMultitaskingPreservesState()).toBe(true)
    expect(ipadPointerUsesSharedRules()).toBe(true)
    expect(phoneWidthAssumptionAllowed()).toBe(false)
  })
})
