/**
 * @file index.ts
 * @description Developer options edge rules (spec 25, PLAT-794..801).
 *
 * Pure, no I/O. Dangerous toggles group behind a second confirmation naming the risk
 * (PLAT-794 rule 2); feature flags default off in release and never sync (PLAT-797);
 * internal builds expire and refuse to run (PLAT-800 rule 1, proposal 90 days).
 */

/** Dangerous toggles need a second confirmation naming the risk (PLAT-794 rule 2). */
export function dangerousToggleConfirm(): 'second-confirmation-naming-risk' {
  return 'second-confirmation-naming-risk'
}

/** Verbose mode warns that logs include sensitive paths; redaction still applies (PLAT-795). */
export function verboseShowsSensitiveWarning(): true {
  return true
}

/** Beta feedback routes to the beta channel, never to public reviews (PLAT-796 rule 2). */
export function betaFeedbackRoute(): 'beta-channel' {
  return 'beta-channel'
}

/** Flags default off in release builds and never sync (PLAT-797). */
export function flagDefaultInRelease(): false {
  return false
}

export function flagStateSyncs(): false {
  return false
}

/** Destructive developer actions require typed confirmation (PLAT-798 rule 2). */
export function destructiveDevActionConfirm(): 'typed-confirmation' {
  return 'typed-confirmation'
}

/** Active simulations show a persistent indicator (PLAT-799 rule 2). */
export const SIMULATION_TOOLS = ['slow-network', 'clock-skew', 'low-memory'] as const

export function simulationIndicator(): 'persistent' {
  return 'persistent'
}

/** Internal builds expire after 90 days and refuse to run (PLAT-800 rule 1, proposal). */
export const INTERNAL_BUILD_EXPIRY_DAYS = 90

export function internalBuildRuns(buildAgeDays: number): boolean {
  return buildAgeDays < INTERNAL_BUILD_EXPIRY_DAYS
}

/** Internal-only features compile out of release builds (PLAT-800 rule 2). */
export function internalFeaturesInRelease(): false {
  return false
}

/** Every developer option documents behavior, risk and reset path (PLAT-801 rule 1). */
export interface DevOptionDoc {
  behavior: string
  risk: string
  resetPath: string
}

export function devOptionDocComplete(doc: DevOptionDoc): boolean {
  return doc.behavior.trim() !== '' && doc.risk.trim() !== '' && doc.resetPath.trim() !== ''
}
