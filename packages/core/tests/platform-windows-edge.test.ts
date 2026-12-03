import { describe, expect, it } from 'vitest'
import {
  FIREWALL_STATE_DETECTION_VERIFIED,
  WEBVIEW2_CHANNELS,
  WINDOWS_10_SUPPORT_DATES_VERIFIED,
  WINDOWS_PACKAGING,
  WINDOWS_VERSIONS,
  backgroundSyncExpectation,
  firewallDiscoveryOutcome,
  modernStandbyResumePlan,
  networkProfileGuidanceDocumented,
  packagingDataLocation,
  packagingFeatureParity,
  packagingMigrationAllowed,
  packagingUpdateCadence,
  runtimeFaultReinstallsApp,
  runtimeInstallRecord,
  webView2Action,
  windowsUiConventions,
  windowsVersionDelta,
  windowsVersionMatrix,
} from '../src/platform-windows-edge'

describe('WebView2 runtime states (PLAT-810)', () => {
  it('a missing runtime runs the documented install or repair flow (rule 1)', () => {
    expect(webView2Action('missing')).toBe('install-or-repair-flow')
  })

  it('a runtime below the minimum shows a targeted update prompt (rule 2)', () => {
    expect(webView2Action('below-minimum')).toBe('targeted-update-prompt')
  })

  it('a corrupted runtime suggests the repair path, never an app reinstall (rule 3)', () => {
    expect(webView2Action('corrupted')).toBe('repair-path')
    expect(runtimeFaultReinstallsApp()).toBe(false)
  })

  it('a healthy runtime offers nothing (rule 4 leaves only the record)', () => {
    expect(webView2Action('ok')).toBe('none')
  })

  it('records the runtime channel in the install record (rule 4)', () => {
    expect(WEBVIEW2_CHANNELS).toEqual(['fixed', 'evergreen'])
    expect(runtimeInstallRecord('evergreen', 'ok')).toEqual({
      channel: 'evergreen',
      state: 'ok',
    })
  })
})

describe('Modern Standby (PLAT-811)', () => {
  it('resume revalidates the network and records per device model (rules 1, 3, 4)', () => {
    expect(modernStandbyResumePlan()).toEqual({
      revalidateNetwork: true,
      backgroundSync: 'lowered',
      recordPerDeviceModel: true,
    })
  })

  it('lowers background sync expectations on Modern Standby machines (rule 2)', () => {
    expect(backgroundSyncExpectation(true)).toBe('lowered')
    expect(backgroundSyncExpectation(false)).toBe('normal')
  })
})

describe('MSIX versus classic installer (PLAT-812)', () => {
  it('feature parity is the default across channels (rule 1)', () => {
    expect(packagingFeatureParity()).toBe('parity-by-default')
    expect(WINDOWS_PACKAGING).toEqual(['msix', 'classic'])
  })

  it('each channel documents its own update cadence (rule 2)', () => {
    expect(packagingUpdateCadence('msix')).toBe('store-managed')
    expect(packagingUpdateCadence('classic')).toBe('self-update')
  })

  it('data locations differ per channel and follow PLAT-162 (rule 3)', () => {
    expect(packagingDataLocation('msix')).toBe('package-container')
    expect(packagingDataLocation('classic')).toBe('per-user-app-data')
  })

  it('channel migration preserves data only through a verified path (rule 4)', () => {
    expect(packagingMigrationAllowed(true)).toBe(true)
    expect(packagingMigrationAllowed(false)).toBe(false)
  })
})

describe('Windows 10 versus 11 (PLAT-813)', () => {
  it('records a behavioural delta per feature and version (rule 1)', () => {
    expect(windowsVersionDelta('tray menu', '10')).toEqual({
      feature: 'tray menu',
      version: '10',
      recorded: true,
    })
  })

  it('keeps Windows 10 support dates unverified (rule 2)', () => {
    expect(WINDOWS_10_SUPPORT_DATES_VERIFIED).toBe(false)
  })

  it('follows each version own conventions (rule 3)', () => {
    expect(windowsUiConventions('10')).toBe('windows-10')
    expect(windowsUiConventions('11')).toBe('windows-11')
  })

  it('covers both versions while supported (rule 4)', () => {
    expect(windowsVersionMatrix()).toEqual(WINDOWS_VERSIONS)
    expect(windowsVersionMatrix()).toEqual(['10', '11'])
  })
})

describe('Windows firewall and LAN sync (PLAT-815)', () => {
  it('an allowed rule keeps discovery (rule 1)', () => {
    expect(firewallDiscoveryOutcome('allowed')).toBe('discovery')
  })

  it('a denied rule degrades to manual connect (rule 2)', () => {
    expect(firewallDiscoveryOutcome('denied')).toBe('manual-connect')
  })

  it('an unknown answer routes to troubleshooting (rule 4)', () => {
    expect(firewallDiscoveryOutcome('unknown')).toBe('troubleshoot')
    expect(FIREWALL_STATE_DETECTION_VERIFIED).toBe(false)
  })

  it('documents network-profile effects for users and admins (rule 3)', () => {
    expect(networkProfileGuidanceDocumented()).toBe(true)
  })
})
