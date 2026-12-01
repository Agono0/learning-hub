/**
 * iOS and macOS local-network error states (spec 25-platform-specific PLAT-151, PLAT-153 rules 1
 * and 2 on the Apple side).
 *
 * Apple has no local-network prompt the app can query: a denial silently stops advertising and
 * scanning at the OS level, and the app only learns about it from failed operations (DISC-026).
 * The state rules live here so both the iOS and the macOS surface read the same cap and the same
 * copy key.
 *
 * Two things this file refuses to do, on purpose:
 * - It never claims background discovery. iOS discovery is foreground-only, so
 *   {@link appleBackgroundDiscoveryAllowed} is a constant `false` rather than a runtime probe.
 * - It never invents a settings link for the iOS 17.4 temporary state: there is no pane for it,
 *   so the copy says so and the banner carries no link (rule 3).
 */

export const APPLE_DISCOVERY_ERRORS = ['local_network_denied', 'ios_174_temporary'] as const

export type AppleDiscoveryError = (typeof APPLE_DISCOVERY_ERRORS)[number]

/** The banner may reappear at most once a day while the state persists (rules 1 and 2). */
export const APPLE_BANNER_INTERVAL_MS = 24 * 60 * 60 * 1000

/**
 * The Settings pane for local network access. The macOS pane moved between releases, so the copy
 * names the version path rather than the URL; the bridge opens this link.
 */
export const APPLE_LOCAL_NETWORK_SETTINGS_LINK =
  'x-apple.systempreferences:com.apple.preference.security?Privacy_LocalNetwork'

export interface AppleBannerInput {
  error: AppleDiscoveryError
  /** When the banner last showed for this error, or null when it never has. */
  lastShownAt?: number | null
  now: number
}

export interface AppleBanner {
  show: boolean
  /** Present only for the denial: the temporary state has no pane to link to (rule 3). */
  deepLink?: string
  copyKey: string
  /** True for the iOS 17.4 state, where the copy has to say discovery may pause on its own. */
  saysNoSettingsLink: boolean
}

/** Decides whether the banner shows now, with the once-a-day cap (rules 1 to 3). */
export function appleDiscoveryBanner(input: AppleBannerInput): AppleBanner {
  const { error, lastShownAt, now } = input
  const copyKey =
    error === 'local_network_denied'
      ? 'platform.apple.local_network_denied'
      : 'platform.apple.ios_174_temporary'
  const elapsed = lastShownAt === null || lastShownAt === undefined ? Infinity : now - lastShownAt
  const due = elapsed >= APPLE_BANNER_INTERVAL_MS
  if (error === 'local_network_denied') {
    return {
      show: due,
      deepLink: APPLE_LOCAL_NETWORK_SETTINGS_LINK,
      copyKey,
      saysNoSettingsLink: false,
    }
  }
  return { show: due, copyKey, saysNoSettingsLink: true }
}

/**
 * Apple discovery never runs in the background, whatever the permission state (rule 4). Constant,
 * not a probe: the app must not be able to claim otherwise by accident.
 */
export function appleBackgroundDiscoveryAllowed(): false {
  return false
}

/** macOS pane path per release, for the copy that names it (rule 1). */
export const MACOS_LOCAL_NETWORK_PANE = {
  ventura_and_later: 'System Settings → Privacy & Security → Local Network',
  sonoma_and_later: 'System Settings → Privacy & Security → Local Network',
} as const
