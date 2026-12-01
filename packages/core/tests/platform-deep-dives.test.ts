import { describe, expect, it } from 'vitest'
import {
  LINUX_TIER1,
  PERMISSION_FLAP_HOLD_MS,
  PERMISSION_FLAP_THRESHOLD,
  SAFARI_EVICTION_WARNING_DAYS,
  WINDOWS_FLOOR,
  androidReferenceDevice,
  backgroundScheduling,
  chromeOsDetection,
  chromeOsMdnsBlockedFallback,
  chromeOsPrimaryBuild,
  deadButtonsAllowed,
  formatSwitchLosesData,
  gmsCallWithoutGms,
  gmsMissingEffects,
  inAppBrowserStorage,
  iosBrowserRules,
  iosGateBy,
  linuxTierBy,
  oemGuidedCardShown,
  permissionFlapping,
  thirdPartyEmbedsShipped,
  unknownOemNotice,
  unverifiedIosAreaDefault,
  wakeTimersRequested,
  waylandHotkeyScope,
  webview2State,
  windowsFeatureRequiresEleven,
  windowsInstallScope,
} from '../src/platform-deep-dives'

describe('windows', () => {
  it('works on 10 and 11 with per-user installs (PLAT-430, PLAT-433)', () => {
    expect(WINDOWS_FLOOR).toBe('windows-10-22H2')
    expect(windowsFeatureRequiresEleven()).toBe(false)
    expect(windowsInstallScope()).toBe('per-user')
  })

  it('guides WebView2 install once before a named failure (PLAT-431)', () => {
    expect(webview2State(true, false)).toBe('ok')
    expect(webview2State(false, false)).toBe('guided-install')
    expect(webview2State(false, true)).toBe('named-failure')
  })

  it('never requests wake timers (PLAT-432 rule 3)', () => {
    expect(wakeTimersRequested()).toBe(false)
  })
})

describe('android oem and ios versions', () => {
  it('keeps Pixel the reference and never weakens its baseline (PLAT-440)', () => {
    expect(androidReferenceDevice()).toBe('pixel')
  })

  it('shows OEM cards only with background features and stays honest on unknown OEMs (PLAT-442)', () => {
    expect(oemGuidedCardShown(false)).toBe(false)
    expect(oemGuidedCardShown(true)).toBe(true)
    expect(unknownOemNotice()).toBe('generic-battery-notice')
  })

  it('survives missing GMS with LAN intact (PLAT-443)', () => {
    expect(gmsMissingEffects()).toContain('lan-sync-continues')
    expect(gmsCallWithoutGms()).toBe('skip-with-log')
  })

  it('gates iOS by capability and holds flapping permissions (PLAT-450, PLAT-451)', () => {
    expect(iosGateBy()).toBe('capability-check')
    expect(PERMISSION_FLAP_THRESHOLD).toEqual({ changes: 5, windowMs: 120000 })
    expect(PERMISSION_FLAP_HOLD_MS).toBe(600000)
    expect(permissionFlapping(5)).toBe(false)
    expect(permissionFlapping(6)).toBe(true)
    expect(unverifiedIosAreaDefault()).toBe('previous-version-behavior')
  })
})

describe('chromeos, linux and browsers', () => {
  it('runs the Android app on ChromeOS with feature-probed detection (PLAT-460, PLAT-461)', () => {
    expect(chromeOsPrimaryBuild()).toBe('android-app')
    expect(chromeOsDetection()).toBe('feature-probing')
    expect(chromeOsMdnsBlockedFallback()).toBe('manual-pairing-with-explanation')
  })

  it('tiers Linux by glibc and never loses data on format switches (PLAT-470, PLAT-472)', () => {
    expect(LINUX_TIER1).toEqual(['ubuntu-lts', 'fedora-workstation'])
    expect(linuxTierBy()).toBe('glibc-and-package-manager')
    expect(formatSwitchLosesData()).toBe(false)
  })

  it('degrades Wayland hotkeys honestly with no dead buttons (PLAT-473)', () => {
    expect(waylandHotkeyScope(true)).toBe('global')
    expect(waylandHotkeyScope(false)).toBe('in-app-only-declared')
    expect(deadButtonsAllowed()).toBe(false)
  })

  it('schedules browser work without long timers and ships no embeds (PLAT-480, PLAT-481)', () => {
    expect(backgroundScheduling()).toBe('service-worker-or-visible-tab')
    expect(thirdPartyEmbedsShipped()).toBe(false)
  })

  it('treats all iOS browsers as Safari and in-app storage as session-only (PLAT-482, PLAT-483)', () => {
    expect(SAFARI_EVICTION_WARNING_DAYS).toBe(7)
    expect(iosBrowserRules('chrome')).toBe('safari-rules')
    expect(inAppBrowserStorage()).toBe('session-only')
  })
})

describe('edge rules (85-89)', () => {
  it('never overrides Focus Assist and ships ARM64 (PLAT-814, PLAT-817)', async () => {
    const m = await import('../src/platform-deep-dives')
    expect(m.overridesFocusAssist()).toBe(false)
    expect(m.windowsArm64BuildShips()).toBe(true)
    expect(m.osRebootCheckpointsWork()).toBe(true)
  })

  it('offers below-baseline devices the last supported version (PLAT-818, PLAT-825)', async () => {
    const m = await import('../src/platform-deep-dives')
    expect(m.belowBaselineDeviceOffer()).toBe('last-supported-version')
    expect(m.regionBehaviorAssumedGlobal()).toBe(false)
  })

  it('watches browser channels and Linux secrets honestly (PLAT-835, PLAT-840, PLAT-842, PLAT-847)', async () => {
    const m = await import('../src/platform-deep-dives')
    expect(m.browserWindowEdgeCoverage()).toBe('edges-tested')
    expect(m.browserBetaSmokeRuns()).toBe('continuous')
    expect(m.linuxResponderDetectionPoint()).toBe('startup')
    expect(m.linuxSecretStorage()).toBe('secret-service-api')
    expect(m.managedDeviceRestriction()).toBe('detect-and-degrade')
  })
})
