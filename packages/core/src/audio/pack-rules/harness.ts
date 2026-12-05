/**
 * Testing a pack before submission (spec 08 file 35, AMB-3305). A local harness
 * with the review thresholds, offline, and nothing uploaded.
 */

/** Rule 1: the checks the harness runs. */
export const HARNESS_CHECKS = [
  'loop-render',
  'loudness',
  'frame-budget',
  'size',
  'contrast',
] as const
export type HarnessCheck = (typeof HARNESS_CHECKS)[number]

/** Rule 2: the thresholds come from the same configuration as review. */
export const THRESHOLD_SOURCE = 'pack-rules/thresholds.ts'

export interface CheckResult {
  check: HarnessCheck
  asset: string
  measured: number
  threshold: number
  pass: boolean
}

/** Rule 1 and rule 3: a pass or fail per check, with the asset and both numbers. */
export function runCheck(
  check: HarnessCheck,
  asset: string,
  measured: number,
  threshold: number,
): CheckResult {
  const pass = check === 'loudness' ? measured >= threshold : measured <= threshold
  return { check, asset, measured, threshold, pass }
}

/** Rule 3: a failing line names the asset and the measured value against the threshold. */
export function failureLine(result: CheckResult): string | null {
  if (result.pass) return null
  return `${result.check}: ${result.asset} measured ${result.measured} against ${result.threshold}`
}

/** Rule 4: it runs offline with no account. */
export function needsNetworkOrAccount(): false {
  return false
}

/** Rule 5: output can be attached, and review still runs its own pass. */
export function reviewTrustsAttachment(): false {
  return false
}

/** Rule 6: it never uploads anything on its own. */
export function uploads(): false {
  return false
}

/** Rule 7: a pass does not promise acceptance for content reasons. */
export function passGuaranteesAcceptance(): false {
  return false
}
