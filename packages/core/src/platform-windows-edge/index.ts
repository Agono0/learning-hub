/**
 * @file index.ts
 * @description Windows runtime, packaging and firewall rules (spec 25, PLAT-810..813, PLAT-815).
 *
 * Contract only. No app file reads this: it is a contract for a platform that does
 * not exist yet, and its only reader is `packages/core/tests/`.
 *
 * Pure, no I/O. Windows ships two packaging channels over one WebView2 runtime, and the runtime
 * itself can be absent, old or corrupted (PLAT-810). The rules here decide what the app offers in
 * each state and what it records, so the repair path is guidance, never a silent reinstall
 * (PLAT-810 rule 3).
 */

/** What the WebView2 runtime probe reports (PLAT-810). */
export type WebView2State = 'missing' | 'below-minimum' | 'corrupted' | 'ok'

/** What the app offers for a runtime state (PLAT-810 rules 1 to 3). */
export type WebView2Action =
  'install-or-repair-flow' | 'targeted-update-prompt' | 'repair-path' | 'none'

/**
 * The runtime state decides the action (PLAT-810 rule 1: missing runs the documented install or
 * repair flow; rule 2: below minimum shows a targeted update prompt; rule 3: corrupted suggests
 * the repair path).
 */
export function webView2Action(state: WebView2State): WebView2Action {
  switch (state) {
    case 'missing':
      return 'install-or-repair-flow'
    case 'below-minimum':
      return 'targeted-update-prompt'
    case 'corrupted':
      return 'repair-path'
    case 'ok':
      return 'none'
  }
}

/**
 * A runtime fault never reinstalls the app (PLAT-810 rule 3). Kept as a named rule so a caller
 * cannot quietly swap in an app reinstall.
 */
export function runtimeFaultReinstallsApp(): false {
  return false
}

/** The WebView2 distribution channel (PLAT-810 rule 4). */
export const WEBVIEW2_CHANNELS = ['fixed', 'evergreen'] as const
export type WebView2Channel = (typeof WEBVIEW2_CHANNELS)[number]

/** What the install record keeps about the runtime (PLAT-810 rule 4). */
export interface RuntimeInstallRecord {
  channel: WebView2Channel
  state: WebView2State
}

/** The runtime channel choice records in the install record (PLAT-810 rule 4). */
export function runtimeInstallRecord(
  channel: WebView2Channel,
  state: WebView2State,
): RuntimeInstallRecord {
  return { channel, state }
}

/**
 * Connected standby (Modern Standby) lowers what background sync promises and revalidates the
 * network on resume (PLAT-811 rules 1 to 3). Per-device-model standby behaviour is recorded in
 * diagnostics (rule 4).
 */
export interface StandbyResumePlan {
  revalidateNetwork: true
  backgroundSync: 'lowered'
  recordPerDeviceModel: true
}

export function modernStandbyResumePlan(): StandbyResumePlan {
  return { revalidateNetwork: true, backgroundSync: 'lowered', recordPerDeviceModel: true }
}

/** Background sync expectation for the machine's standby model (PLAT-811 rule 2). */
export function backgroundSyncExpectation(modernStandby: boolean): 'lowered' | 'normal' {
  return modernStandby ? 'lowered' : 'normal'
}

/** The two Windows install shapes (PLAT-812). */
export const WINDOWS_PACKAGING = ['msix', 'classic'] as const
export type WindowsPackaging = (typeof WINDOWS_PACKAGING)[number]

/**
 * Feature parity between packaging channels is the default, and any difference documents
 * (PLAT-812 rule 1).
 */
export function packagingFeatureParity(): 'parity-by-default' {
  return 'parity-by-default'
}

/** How each channel updates, and its cadence (PLAT-812 rule 2). */
export function packagingUpdateCadence(
  packaging: WindowsPackaging,
): 'store-managed' | 'self-update' {
  return packaging === 'msix' ? 'store-managed' : 'self-update'
}

/** Where each channel keeps app data (PLAT-812 rule 3, following PLAT-162). */
export function packagingDataLocation(
  packaging: WindowsPackaging,
): 'package-container' | 'per-user-app-data' {
  return packaging === 'msix' ? 'package-container' : 'per-user-app-data'
}

/**
 * Moving between channels preserves data only through a verified path (PLAT-812 rule 4). An
 * unverified path is refused rather than attempted.
 */
export function packagingMigrationAllowed(verified: boolean): boolean {
  return verified === true
}

/** A supported Windows client version (PLAT-813). */
export const WINDOWS_VERSIONS = ['10', '11'] as const
export type WindowsVersion = (typeof WINDOWS_VERSIONS)[number]

/**
 * Windows 10 end-of-support dates are not verified in this repo, so a plan may state dates only
 * as unverified (PLAT-813 rule 2).
 */
export const WINDOWS_10_SUPPORT_DATES_VERIFIED = false

/** Behavioural deltas are recorded per feature, one record per supported version (PLAT-813 r1). */
export interface WindowsVersionDelta {
  feature: string
  version: WindowsVersion
  recorded: true
}

export function windowsVersionDelta(feature: string, version: WindowsVersion): WindowsVersionDelta {
  return { feature, version, recorded: true }
}

/** Each version keeps its own UI conventions where they diverge (PLAT-813 rule 3). */
export function windowsUiConventions(version: WindowsVersion): 'windows-10' | 'windows-11' {
  return version === '10' ? 'windows-10' : 'windows-11'
}

/** Both versions stay in the test matrix while supported (PLAT-813 rule 4). */
export function windowsVersionMatrix(): readonly WindowsVersion[] {
  return WINDOWS_VERSIONS
}

/** What the firewall answered the first-run prompt (PLAT-815). */
export type FirewallAnswer = 'allowed' | 'denied' | 'unknown'

/**
 * A denied firewall rule degrades to manual connect instead of failing discovery silently
 * (PLAT-815 rule 2). An unknown answer routes to the troubleshooting flow (rule 4).
 */
export function firewallDiscoveryOutcome(
  answer: FirewallAnswer,
): 'discovery' | 'manual-connect' | 'troubleshoot' {
  switch (answer) {
    case 'allowed':
      return 'discovery'
    case 'denied':
      return 'manual-connect'
    case 'unknown':
      return 'troubleshoot'
  }
}

/** Firewall state detection differs per Windows version and is unverified (PLAT-815 rule 4). */
export const FIREWALL_STATE_DETECTION_VERIFIED = false

/**
 * Network-profile effects are documented for users and admins rather than guessed at runtime
 * (PLAT-815 rule 3).
 */
export function networkProfileGuidanceDocumented(): true {
  return true
}
