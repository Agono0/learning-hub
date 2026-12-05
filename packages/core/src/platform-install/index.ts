/**
 * @file index.ts
 * @description Install, uninstall and footprint rules (spec 25, PLAT-340..343, PLAT-858..865).
 *
 * Pure, no I/O. Budgets and targets are proposals.
 */

/** Install size budgets in bytes (PLAT-340 rule 1, proposals). */
export const SIZE_BUDGETS = {
  mobileBundleBytes: 50 * 1024 * 1024,
  desktopInstallerBytes: 120 * 1024 * 1024,
  webShellCompressedBytes: 2 * 1024 * 1024,
} as const

/** A size regression over this share fails the release pipeline (PLAT-340 rule 2, proposal). */
export const SIZE_REGRESSION_FAIL_RATIO = 0.1

/**
 * Whether a release size measurement fails the pipeline (PLAT-340 rules 2 and 4). Both download
 * and installed sizes budget independently.
 */
export function sizeRegressionFails(previousBytes: number, currentBytes: number): boolean {
  if (!Number.isFinite(previousBytes) || previousBytes <= 0) return false
  return currentBytes > previousBytes * (1 + SIZE_REGRESSION_FAIL_RATIO)
}

/** First-run rules (PLAT-341). */
export function firstLaunchPermissionAskAllowed(): false {
  return false
}

export function signInSkippable(): true {
  return true
}

export function firstRunCarouselAllowed(): false {
  return false
}

/** Time-to-first-interaction target in ms (PLAT-341 rule 4, proposal). */
export const FIRST_INTERACTION_TARGET_MS = 3_000

/**
 * Uninstall cleanup (PLAT-342, PLAT-860). App data, caches, registrations and scheduled tasks
 * go (rule 1); user-exported files outside app storage are never touched (rule 2); credentials
 * remove regardless of the retention choice (PLAT-860 rule 3); no survey page ever opens
 * automatically (PLAT-342 rule 4).
 */
export type UninstallTarget =
  'app-data' | 'caches' | 'registrations' | 'scheduled-tasks' | 'user-exports' | 'credentials'

export function uninstallRemoves(target: UninstallTarget): boolean {
  return target !== 'user-exports'
}

export function uninstallSurveyAllowed(): false {
  return false
}

/** Reinstall after full cleanup behaves as first install (PLAT-860 rule 4). */
export function reinstallAfterFullCleanup(): 'first-install' {
  return 'first-install'
}

/**
 * Side-by-side channel installs (PLAT-343): beta uses a distinct application ID and data root
 * (rule 1), each channel's updater offers only its own builds (rule 4).
 */
export function channelDataRoot(channel: 'stable' | 'beta'): string {
  return channel === 'beta' ? 'learning-hub-beta' : 'learning-hub'
}

export function channelsShareDataRoot(): false {
  return false
}

export function updaterOffersChannel(
  current: 'stable' | 'beta',
  offered: 'stable' | 'beta',
): boolean {
  return current === offered
}

/**
 * Partial installs (PLAT-858): interruption resumes or rolls back per the platform installer
 * (rule 1); a partial state detected on next launch offers repair (rule 2); failures report a
 * typed reason, never generic (rule 4).
 */
export type InstallFailureReason =
  'disk-full' | 'network' | 'corrupted-package' | 'os-blocked' | 'unknown'

export type PartialInstallAction = 'resume' | 'rollback' | 'repair-offer'

export function partialInstallAction(
  state: 'interrupted' | 'detected-on-launch',
): PartialInstallAction {
  return state === 'interrupted' ? 'rollback' : 'repair-offer'
}

/**
 * Downgrades (PLAT-863): they detect and follow the rollback rules, warn about incompatible
 * data before completing where possible (rule 2), and never silently corrupt data.
 */
export type DowngradeAction = 'warn-then-proceed' | 'block'

export function downgradeAction(dataCompatible: boolean): DowngradeAction {
  return dataCompatible ? 'warn-then-proceed' : 'block'
}

/** A tampered install refuses to run with a typed error (PLAT-865 rule 2). */
export type IntegrityVerdict = 'run' | 'refuse-typed-error'

export function installIntegrityVerdict(signatureValid: boolean): IntegrityVerdict {
  return signatureValid ? 'run' : 'refuse-typed-error'
}

/** Managed installs may skip consumer first-run steps per policy (PLAT-864 rule 1). */
export function managedInstallSkipsFirstRun(policySkip: boolean): boolean {
  return policySkip
}
