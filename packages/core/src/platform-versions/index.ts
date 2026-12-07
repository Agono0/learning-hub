/**
 * @file index.ts
 * @description Version support and deprecation rules (spec 25, PLAT-190..194).
 *
 * Pure, no I/O. Floors are proposals until the support policy is ratified. Features degrade by
 * capability, never by version checks alone (PLAT-190 rule 2, PLAT-194 rule 2). End-of-support
 * never blocks access to existing data: read and export always work (PLAT-190 rule 4).
 */

/** Minimum install floors per platform (proposals: PLAT-190..194 rule 1). */
export const VERSION_FLOORS = {
  androidApi: 29,
  iosMajor: 16,
  macosMajor: 13,
  /** Windows 10 22H2 as a build number floor. */
  windowsBuild: 19045,
  /** Browsers: last two majors; checked as (currentMajor - 1). */
  browserMajorsBack: 2,
} as const

export type SupportVerdict =
  | { kind: 'supported' }
  | { kind: 'warn-ends-soon'; endDate: string }
  | { kind: 'below-floor-final-version' }
  | { kind: 'unknown' }

/**
 * Where a platform version sits against its floor (PLAT-190 rule 3). One major version behind
 * warns with the end date named; below the floor gets the final-version notice. Either way,
 * read and export keep working (rule 4).
 *
 * A version or a floor the caller could not measure is not a version that passed: both sides have
 * to be real numbers before there is a verdict to give, so a non-finite one answers `unknown`
 * rather than `supported`. `supported` is a claim about a version, and there is no version here.
 */
export function versionSupport(
  current: number,
  floor: number,
  endsSoonDate: string,
): SupportVerdict {
  if (!Number.isFinite(current) || !Number.isFinite(floor)) return { kind: 'unknown' }
  if (current >= floor) return { kind: 'supported' }
  if (current === floor - 1) return { kind: 'warn-ends-soon', endDate: endsSoonDate }
  return { kind: 'below-floor-final-version' }
}

/** Whether end-of-support may block reading or exporting existing data (rule 4): never. */
export function endOfSupportBlocksData(): false {
  return false
}

/**
 * Whether a capability is available. Always a capability answer, never a version inference
 * (PLAT-190 rule 2, PLAT-194 rule 2); the caller detects the capability at runtime.
 */
export function capabilityAvailable(detected: boolean): boolean {
  return detected
}

/** Whether user-agent gating may decide anything (PLAT-194 rule 2): never. */
export function userAgentGatingAllowed(): false {
  return false
}

/**
 * What an unsupported browser gets: a notice naming what will not work, with app download
 * links; core reading still works where possible (PLAT-194 rule 3).
 */
export function unsupportedBrowserOutcome(): 'notice-with-download-links-core-reading' {
  return 'notice-with-download-links-core-reading'
}

/** JavaScript disabled gets a plain-language explanation page, never a blank screen (rule 4). */
export function noJsOutcome(): 'explanation-page' {
  return 'explanation-page'
}

/** An unknown Linux distribution warns in the log and runs (PLAT-193 rule 3). */
export function unknownLinuxDistroOutcome(): 'warn-and-run' {
  return 'warn-and-run'
}
