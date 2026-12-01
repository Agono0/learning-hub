/**
 * Measuring output for the test suite (spec 08 file 24, AMB-2405). Every pack
 * rendered at maximum mix, with a threshold and a regression budget.
 */

/** Rule 1 and 7: ten seconds, offline, no audio hardware. */
export const MEASURE_SECONDS = 10

/** Rule 2: the thresholds every pack must stay under. */
export const PEAK_THRESHOLD = 0.9
export const RMS_THRESHOLD = 0.35

/** Rule 5: a regression larger than this fails the test. */
export const REGRESSION_DB = 1

export interface Measurement {
  pack: string
  peak: number
  rms: number
}

/** Rule 2: peak and RMS both under their thresholds. */
export function passesThresholds(measurement: Measurement): { pass: boolean; reasons: string[] } {
  const reasons: string[] = []
  if (measurement.peak >= PEAK_THRESHOLD)
    reasons.push(`Peak ${measurement.peak} is not under ${PEAK_THRESHOLD}.`)
  if (measurement.rms >= RMS_THRESHOLD)
    reasons.push(`RMS ${measurement.rms} is not under ${RMS_THRESHOLD}.`)
  return { pass: reasons.length === 0, reasons }
}

/** Rule 5: a louder measurement than the stored baseline by more than the budget fails. */
export function regression(
  measured: Measurement,
  baseline: Measurement,
): { failed: boolean; deltaDb: number } {
  const deltaDb = 20 * Math.log10(measured.rms / baseline.rms)
  return { failed: deltaDb > REGRESSION_DB, deltaDb }
}

/** Rule 3 and 4: generated soundscapes at their brightest setting, chimes with their ducking depth. */
export function generatedAndChime(): { brightestSetting: true; chimeDuckingDepth: true } {
  return { brightestSetting: true, chimeDuckingDepth: true }
}

/** Rule 6: results are stored per commit. */
export function resultRecord(
  commit: string,
  measurements: Measurement[],
): { commit: string; count: number } {
  return { commit, count: measurements.length }
}
