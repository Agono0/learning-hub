/**
 * @file index.ts
 * @description Platform error-state rules (spec 25, PLAT-150..156).
 *
 * Pure, no I/O. Every error state has a retry action and none locks the user out of manual
 * pairing-code entry (PLAT-150 rule 4); informational states never show a red error screen
 * (PLAT-154 rule 4).
 */

/**
 * Android BLE denial escalation (PLAT-150 rule 1): rationale and re-ask once, settings deep
 * link the second time, never a third ask in the same session.
 */
export type BleDenialStep = 'rationale-and-reask' | 'settings-deep-link' | 'silent'

export function bleDenialStep(denialsThisSession: number): BleDenialStep {
  if (denialsThisSession <= 1) return 'rationale-and-reask'
  if (denialsThisSession === 2) return 'settings-deep-link'
  return 'silent'
}

/** Missing Google Play services: one-time banner, rest of sync unaffected (PLAT-150 rule 2). */
export function playServicesMissingEffect(): 'banner-local-discovery-off' {
  return 'banner-local-discovery-off'
}

/** Battery-saver throttling shows a non-blocking sheet notice, never a dialog (PLAT-150 rule 3). */
export function batterySaverNotice(): 'inline-sheet-notice' {
  return 'inline-sheet-notice'
}

/** Every error state keeps manual pairing-code entry available (PLAT-150 rule 4). */
export function manualPairingAlwaysAvailable(): true {
  return true
}

/** iOS local-network denial: banner with a Settings deep link, at most once per day (PLAT-151). */
export const IOS_DENIAL_BANNER_MAX_PER_DAY = 1

export function iosBannerAllowed(lastShownDay: string | null, today: string): boolean {
  return lastShownDay !== today
}

/** The app never claims background discovery on iOS (PLAT-151 rule 4). */
export function iosBackgroundDiscoveryClaimed(): false {
  return false
}

/** The app never asks the user to disable the firewall globally (PLAT-152 rule 4). */
export function firewallGlobalDisableAsked(): false {
  return false
}

/** Linux without Avahi: per-distro setup hints plus manual pairing fallback (PLAT-153 rule 2). */
export function linuxMdnsMissingSurface(): 'setup-card-with-fallback' {
  return 'setup-card-with-fallback'
}

/** The app never installs system daemons itself (PLAT-153 rule 4). */
export function installsSystemDaemons(): false {
  return false
}

/** Web and PWA failures stay informational; no red error screens (PLAT-154 rule 4). */
export type WebErrorTone = 'informational'

export function webErrorTone(): WebErrorTone {
  return 'informational'
}

/** A failed service worker update keeps the old worker and retries next visit (PLAT-154 rule 3). */
export function serviceWorkerUpdateFailure(): 'keep-old-retry-next-visit' {
  return 'keep-old-retry-next-visit'
}

/** CLI parse failures exit non-zero with `error:` on stderr and no partial output (PLAT-155 rule 2). */
export interface CliFailure {
  exitCode: number
  stderrPrefix: 'error:'
  partialOutput: false
}

export function cliParseFailure(): CliFailure {
  return { exitCode: 1, stderrPrefix: 'error:', partialOutput: false }
}

/** MCP tool failures return structured errors and never throw through the protocol (PLAT-155 rule 3). */
export function mcpFailureStyle(): 'structured-error' {
  return 'structured-error'
}

/** Extension surfaces are machine-readable first, human-readable second (PLAT-155 rule 4). */
export function extensionErrorFormat(): 'machine-first' {
  return 'machine-first'
}

/** A lower-versioned update package is always rejected; no automatic downgrade (PLAT-156 rule 3). */
export function updatePackageAccepted(packageVersion: number, runningVersion: number): boolean {
  return packageVersion >= runningVersion
}

/** Enterprise pause shows the paused state with the managing policy named (PLAT-156 rule 4). */
export function enterprisePauseVisible(): true {
  return true
}
