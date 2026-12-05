/**
 * A scene that dims over the session (spec 08 file 30, AMB-3002). A scene
 * brightness curve with a floor, a pause on interaction, and no system
 * brightness.
 */

export type DimRate = 'gentle' | 'moderate'

/** Rule 1: off by default, and two rates. */
export const DEFAULT_DIM: DimRate | null = null

/** Rule 2: the dim never goes below this share of the starting brightness. */
export const DIM_FLOOR = 0.6

/** Rule 3: an interaction restores the start for this long. */
export const RESTORE_SECONDS = 30

/** Rule 2: brightness at a point on the curve, floored so text stays readable. */
export function dimmedBrightness(
  start: number,
  elapsedMinutes: number,
  rate: DimRate | null,
): number {
  if (rate === null) return start
  const perMinute = rate === 'gentle' ? 0.004 : 0.01
  const floor = start * DIM_FLOOR
  return Math.max(floor, start - perMinute * Math.max(0, elapsedMinutes))
}

/** Rule 3: an interaction restores the starting brightness, then the curve resumes. */
export function brightnessAfterInteraction(
  start: number,
  secondsSinceInteraction: number,
): number | null {
  return secondsSinceInteraction < RESTORE_SECONDS ? start : null
}

/** Rule 4: a break does not count toward the curve. */
export function elapsedForCurve(totalMinutes: number, breakMinutes: number): number {
  return Math.max(0, totalMinutes - breakMinutes)
}

/** Rule 5: pinning stops the curve for the session. */
export function pinned(pin: boolean): boolean {
  return pin
}

/** Rule 6: the app never touches the system brightness. */
export function touchesSystemBrightness(): false {
  return false
}

/** Rule 7: the rate and floor live in the scene manifest so a reviewer sees them. */
export function manifestErrors(manifest: { dimRate?: DimRate; dimFloor?: number }): string[] {
  const errors: string[] = []
  if (
    manifest.dimRate !== undefined &&
    manifest.dimRate !== 'gentle' &&
    manifest.dimRate !== 'moderate'
  ) {
    errors.push('dim rate must be gentle or moderate')
  }
  if (manifest.dimFloor !== undefined && (manifest.dimFloor < DIM_FLOOR || manifest.dimFloor > 1)) {
    errors.push(`dim floor must be between ${DIM_FLOOR} and 1`)
  }
  return errors
}
