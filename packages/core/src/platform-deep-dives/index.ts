/**
 * @file index.ts
 * @description Per-OS deep-dive rules (spec 25, PLAT-430..433, 440..443, 450..453, 460..462,
 * 470..473, 480..483).
 *
 * Pure, no I/O. Features degrade by capability check, never by version check alone
 * (PLAT-450 rule 1); the app never instructs disabling security features (PLAT-442 rule 4);
 * detection uses feature and container probing, never model or UA strings (PLAT-461 rule 4).
 */

/** Windows: every feature works on 10 and 11; 11-only visuals are progressive enhancements (PLAT-430). */
export const WINDOWS_FLOOR = 'windows-10-22H2'

export function windowsFeatureRequiresEleven(): false {
  return false
}

/** WebView2: bind the evergreen stable runtime; missing runtime gets a guided install, one retry, then a named failure (PLAT-431). */
export type WebView2State = 'ok' | 'guided-install' | 'named-failure'

export function webview2State(runtimePresent: boolean, installRetried: boolean): WebView2State {
  if (runtimePresent) return 'ok'
  return installRetried ? 'named-failure' : 'guided-install'
}

/** Discovery yields to sleep; wake timers are never requested (PLAT-432 rule 3). */
export function wakeTimersRequested(): false {
  return false
}

/** All Windows installs are per user; per-machine is out of scope (PLAT-433 rule 3). */
export function windowsInstallScope(): 'per-user' {
  return 'per-user'
}

/** Pixel is the reference target; a Pixel-passing feature that fails elsewhere is an OEM issue, never a reason to weaken the baseline (PLAT-440). */
export function androidReferenceDevice(): 'pixel' {
  return 'pixel'
}

/** OEM autostart guidance appears only when a background feature is enabled, never at install (PLAT-442 rule 2). */
export function oemGuidedCardShown(backgroundFeatureEnabled: boolean): boolean {
  return backgroundFeatureEnabled
}

/** Unmatched OEMs fall back to the generic notice; the app never claims certainty about an unrecognized OEM (PLAT-442 rule 3). */
export function unknownOemNotice(): 'generic-battery-notice' {
  return 'generic-battery-notice'
}

/** GMS absence disables Google-backed features only; LAN and Wi-Fi Direct continue (PLAT-443 rule 1). */
export function gmsMissingEffects(): readonly string[] {
  return ['google-features-off', 'lan-sync-continues', 'wifi-direct-continues']
}

/** A GMS-dependent call is checked at runtime and skipped with a log line, never crashed (PLAT-443 rule 4). */
export function gmsCallWithoutGms(): 'skip-with-log' {
  return 'skip-with-log'
}

/** iOS: capability checks, never version checks alone (PLAT-450 rule 1). */
export function iosGateBy(): 'capability-check' {
  return 'capability-check'
}

/** iOS 17.4 permission flapping holds discovery paused for 10 minutes (PLAT-451 rule 3, proposals). */
export const PERMISSION_FLAP_THRESHOLD = { changes: 5, windowMs: 120_000 }
export const PERMISSION_FLAP_HOLD_MS = 600_000

export function permissionFlapping(changesInWindow: number): boolean {
  return changesInWindow > PERMISSION_FLAP_THRESHOLD.changes
}

/** An unverified iOS 18 area defaults to iOS 17 behavior with a log line (PLAT-452 rule 3). */
export function unverifiedIosAreaDefault(): 'previous-version-behavior' {
  return 'previous-version-behavior'
}

/** ChromeOS: the Android app is primary; detection probes features, never model strings (PLAT-460, PLAT-461). */
export function chromeOsPrimaryBuild(): 'android-app' {
  return 'android-app'
}

export function chromeOsDetection(): 'feature-probing' {
  return 'feature-probing'
}

/** Blocked container mDNS falls back to manual pairing with an explanation (PLAT-461 rule 2). */
export function chromeOsMdnsBlockedFallback(): 'manual-pairing-with-explanation' {
  return 'manual-pairing-with-explanation'
}

/** Linux tiers decided by glibc and package manager, not brand (PLAT-470 rule 3). */
export const LINUX_TIER1 = ['ubuntu-lts', 'fedora-workstation'] as const

export function linuxTierBy(): 'glibc-and-package-manager' {
  return 'glibc-and-package-manager'
}

/** Avahi states distinguish installed-not-running from not-installed (PLAT-471 rule 2). */
export type AvahiState = 'running' | 'installed-not-running' | 'not-installed'

/** AppImage and deb share data roots; switching formats never loses data (PLAT-472 rule 3). */
export function formatSwitchLosesData(): false {
  return false
}

/** Wayland without portal support degrades global hotkeys to in-app-only, with the setting saying so (PLAT-473 rule 1). */
export function waylandHotkeyScope(portalAvailable: boolean): 'global' | 'in-app-only-declared' {
  return portalAvailable ? 'global' : 'in-app-only-declared'
}

/** A silently unavailable Wayland feature is detected and named, never a dead button (PLAT-473 rule 4). */
export function deadButtonsAllowed(): false {
  return false
}

/** Browsers: scheduled work uses the service worker or visible-tab checks, never long background timers (PLAT-480 rule 3). */
export function backgroundScheduling(): 'service-worker-or-visible-tab' {
  return 'service-worker-or-visible-tab'
}

/** The app ships no third-party embeds (PLAT-481 rule 3). */
export function thirdPartyEmbedsShipped(): false {
  return false
}

/** Safari: warn when web-only data is unvisited for 7 days, offering export (PLAT-482 rule 1, proposal). */
export const SAFARI_EVICTION_WARNING_DAYS = 7

/** All iOS browsers follow Safari rules (PLAT-482 rule 2). */
export function iosBrowserRules(browserName: string): 'safari-rules' {
  void browserName
  return 'safari-rules'
}

/** In-app browser storage is treated as session-only regardless of API answers (PLAT-483 rule 2). */
export function inAppBrowserStorage(): 'session-only' {
  return 'session-only'
}

/** Focus Assist rules are the user's; the app never overrides them (PLAT-814). */
export function overridesFocusAssist(): false {
  return false
}

/** Native ARM64 Windows builds ship per the ABI selection rules (PLAT-817). */
export function windowsArm64BuildShips(): true {
  return true
}

/** Below-baseline devices get the documented last-supported version (PLAT-818). */
export function belowBaselineDeviceOffer(): 'last-supported-version' {
  return 'last-supported-version'
}

/** Region-dependent behaviors record per region, never assumed global (PLAT-825). */
export function regionBehaviorAssumedGlobal(): false {
  return false
}

/** OS update reboots checkpoint work first (PLAT-816). */
export function osRebootCheckpointsWork(): true {
  return true
}

/** The supported browser version window is documented with test coverage at the edges (PLAT-842). */
export function browserWindowEdgeCoverage(): 'edges-tested' {
  return 'edges-tested'
}

/** Canary and beta smoke tests run continuously to catch auto-update breakage (PLAT-847). */
export function browserBetaSmokeRuns(): 'continuous' {
  return 'continuous'
}

/** Responder detection runs at startup on Linux (PLAT-835). */
export function linuxResponderDetectionPoint(): 'startup' {
  return 'startup'
}

/** Linux secret storage uses the Secret Service API where available (PLAT-840). */
export function linuxSecretStorage(): 'secret-service-api' {
  return 'secret-service-api'
}

/** Managed ChromeOS devices detect policy restrictions and degrade honestly (PLAT-830). */
export function managedDeviceRestriction(): 'detect-and-degrade' {
  return 'detect-and-degrade'
}
