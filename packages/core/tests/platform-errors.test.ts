import { describe, expect, it } from 'vitest'
import {
  IOS_DENIAL_BANNER_MAX_PER_DAY,
  batterySaverNotice,
  bleDenialStep,
  cliParseFailure,
  enterprisePauseVisible,
  extensionErrorFormat,
  firewallGlobalDisableAsked,
  installsSystemDaemons,
  iosBackgroundDiscoveryClaimed,
  iosBannerAllowed,
  linuxMdnsMissingSurface,
  manualPairingAlwaysAvailable,
  mcpFailureStyle,
  playServicesMissingEffect,
  serviceWorkerUpdateFailure,
  updatePackageAccepted,
  webErrorTone,
} from '../src/platform-errors'

describe('android discovery errors', () => {
  it('escalates BLE denial and never asks a third time in a session (PLAT-150 rule 1)', () => {
    expect(bleDenialStep(1)).toBe('rationale-and-reask')
    expect(bleDenialStep(2)).toBe('settings-deep-link')
    expect(bleDenialStep(3)).toBe('silent')
  })

  it('keeps manual pairing available and banners informational (PLAT-150 rules 2-4)', () => {
    expect(playServicesMissingEffect()).toBe('banner-local-discovery-off')
    expect(batterySaverNotice()).toBe('inline-sheet-notice')
    expect(manualPairingAlwaysAvailable()).toBe(true)
  })
})

describe('ios and desktop errors', () => {
  it('shows the iOS denial banner at most once per day (PLAT-151 rule 2)', () => {
    expect(IOS_DENIAL_BANNER_MAX_PER_DAY).toBe(1)
    expect(iosBannerAllowed(null, '2026-12-01')).toBe(true)
    expect(iosBannerAllowed('2026-12-01', '2026-12-01')).toBe(false)
    expect(iosBannerAllowed('2026-11-30', '2026-12-01')).toBe(true)
    expect(iosBackgroundDiscoveryClaimed()).toBe(false)
  })

  it('never asks for global firewall changes or installs daemons (PLAT-152, PLAT-153)', () => {
    expect(firewallGlobalDisableAsked()).toBe(false)
    expect(linuxMdnsMissingSurface()).toBe('setup-card-with-fallback')
    expect(installsSystemDaemons()).toBe(false)
  })
})

describe('web, extension and updater errors', () => {
  it('keeps web failures informational and the old worker on update failure (PLAT-154)', () => {
    expect(webErrorTone()).toBe('informational')
    expect(serviceWorkerUpdateFailure()).toBe('keep-old-retry-next-visit')
  })

  it('keeps CLI and MCP failures machine-readable (PLAT-155)', () => {
    const failure = cliParseFailure()
    expect(failure.exitCode).toBe(1)
    expect(failure.stderrPrefix).toBe('error:')
    expect(failure.partialOutput).toBe(false)
    expect(mcpFailureStyle()).toBe('structured-error')
    expect(extensionErrorFormat()).toBe('machine-first')
  })

  it('rejects downgrades and names the enterprise pause policy (PLAT-156)', () => {
    expect(updatePackageAccepted(2, 1)).toBe(true)
    expect(updatePackageAccepted(1, 2)).toBe(false)
    expect(enterprisePauseVisible()).toBe(true)
  })
})
