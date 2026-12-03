/** Spec 25 PLAT-151 and PLAT-153: Apple and desktop discovery error states. */
import { describe, expect, it } from 'vitest'
import {
  APPLE_BANNER_INTERVAL_MS,
  APPLE_LOCAL_NETWORK_SETTINGS_LINK,
  appleBackgroundDiscoveryAllowed,
  appleDiscoveryBanner,
} from '../src/discovery/apple-errors'
import {
  DESKTOP_DISCOVERY_ERRORS,
  LINUX_HINT_DISTROS,
  desktopErrorFor,
  linuxSetupCard,
  macosDeniedBanner,
} from '../src/discovery/desktop-errors'

const DAY = 24 * 60 * 60 * 1000
const now = Date.parse('2026-12-01T22:00:00Z')

describe('Apple local-network states (PLAT-151)', () => {
  it('shows the denial banner with the settings deep link', () => {
    const banner = appleDiscoveryBanner({ error: 'local_network_denied', now })
    expect(banner.show).toBe(true)
    expect(banner.deepLink).toBe(APPLE_LOCAL_NETWORK_SETTINGS_LINK)
    expect(banner.saysNoSettingsLink).toBe(false)
  })

  it('caps the banner at once a day while the state persists', () => {
    const shown = appleDiscoveryBanner({ error: 'local_network_denied', now })
    expect(shown.show).toBe(true)
    expect(
      appleDiscoveryBanner({ error: 'local_network_denied', lastShownAt: now, now: now + DAY - 1 })
        .show,
    ).toBe(false)
    expect(
      appleDiscoveryBanner({ error: 'local_network_denied', lastShownAt: now, now: now + DAY })
        .show,
    ).toBe(true)
    expect(APPLE_BANNER_INTERVAL_MS).toBe(DAY)
  })

  it('says there is no settings link for the iOS 17.4 temporary state', () => {
    const banner = appleDiscoveryBanner({ error: 'ios_174_temporary', now })
    expect(banner.show).toBe(true)
    expect(banner.deepLink).toBeUndefined()
    expect(banner.saysNoSettingsLink).toBe(true)
    expect(banner.copyKey).toBe('platform.apple.ios_174_temporary')
  })

  it('never claims background discovery on Apple', () => {
    expect(appleBackgroundDiscoveryAllowed()).toBe(false)
  })
})

describe('desktop states (PLAT-153)', () => {
  it('names the pane path in the macOS banner, once a day', () => {
    const banner = macosDeniedBanner({ now })
    expect(banner.show).toBe(true)
    expect(banner.panePath).toContain('Local Network')
    expect(macosDeniedBanner({ lastShownAt: now, now: now + 1000 }).show).toBe(false)
    expect(banner.manualPairingCode).toBe(true)
  })

  it('gives per-distro hints for the top distributions only, and never installs a daemon', () => {
    const card = linuxSetupCard()
    expect(card.hints.map((hint) => hint.distro)).toEqual([...LINUX_HINT_DISTROS])
    expect(card.hints.every((hint) => hint.steps.length > 0)).toBe(true)
    expect(card.installsDaemon).toBe(false)
    expect(card.manualPairingCode).toBe(true)
  })

  it('narrows the card to one distribution when the probe knows it', () => {
    expect(linuxSetupCard('arch').hints.map((hint) => hint.distro)).toEqual(['arch'])
  })

  it('maps a probe result to the right error, and to none when healthy', () => {
    expect(desktopErrorFor({ platform: 'macos', localNetworkDenied: true })).toBe(
      'macos_local_network_denied',
    )
    expect(desktopErrorFor({ platform: 'macos', localNetworkDenied: false })).toBeNull()
    expect(desktopErrorFor({ platform: 'linux', mdnsResponderRunning: false })).toBe(
      'linux_no_mdns_responder',
    )
    expect(desktopErrorFor({ platform: 'linux', mdnsResponderRunning: true })).toBeNull()
    expect([...DESKTOP_DISCOVERY_ERRORS]).toEqual([
      'macos_local_network_denied',
      'linux_no_mdns_responder',
    ])
  })
})
