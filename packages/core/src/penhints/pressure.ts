/**
 * HNG-001: pen pressure shapes the line, and only a pen does. A mouse reports
 * 0.5 while pressed and a finger reports nothing meaningful, so both keep the
 * constant width the pad draws today and no input type loses a feature.
 */
export type PressureCurve = 'light' | 'normal' | 'firm'
export type PointerKind = 'pen' | 'touch' | 'mouse'

export const BASE_WIDTHS = { fine: 2, medium: 4, thick: 8 } as const

/**
 * The exponent per preset. A firm curve reaches full width with less pressure,
 * so at half pressure light is the thinnest and firm the thickest, which is the
 * order the spec asks for.
 */
const CURVE_EXPONENT: Record<PressureCurve, number> = { light: 1.6, normal: 1, firm: 0.6 }

export const DEFAULT_CURVE: PressureCurve = 'normal'

/** Share of the base width at no pressure (rule 3). */
export const PRESSURE_FLOOR = 0.4

/** Share of the base width at full pressure (rule 3). */
export const PRESSURE_PEAK = 1.6

function clamp01(value: number, fallback: number): number {
  if (!Number.isFinite(value)) return fallback
  return Math.min(1, Math.max(0, value))
}

/**
 * Rule 3: 0.4 times the base at no pressure, 1.6 times at full pressure.
 *
 * `floor` and `peak` are there so a pen preset can keep its own base width and raise its own floor
 * (INK-002) without a second pressure curve: the shape of the curve is decided here, once, and the
 * preset only supplies the two ends. A caller that leaves them out gets the spec's numbers.
 */
export function strokeWidth(
  base: number,
  pressure: number,
  pointerType: PointerKind,
  curve: PressureCurve = DEFAULT_CURVE,
  floor: number = PRESSURE_FLOOR,
  peak: number = PRESSURE_PEAK,
): number {
  if (pointerType !== 'pen') return base
  const p = clamp01(pressure, 0.5)
  const bottom = clamp01(floor, PRESSURE_FLOOR)
  // The peak is above 1 by design (1.6), so it is checked for sanity rather than clamped to 1.
  const top = Number.isFinite(peak) && peak > 0 ? Math.max(bottom, peak) : PRESSURE_PEAK
  return base * (bottom + (top - bottom) * Math.pow(p, CURVE_EXPONENT[curve]))
}

/** Rule 5: the test pad only appears once a pen has actually been seen. */
export function showTestPad(seenPointerTypes: PointerKind[]): boolean {
  return seenPointerTypes.includes('pen')
}

/** Rule 7: the curve is stored per device, because pens differ. */
export interface PenDevicePrefs {
  deviceId: string
  curve: PressureCurve
}

export function saveCurve(
  prefs: PenDevicePrefs[],
  deviceId: string,
  curve: PressureCurve,
): PenDevicePrefs[] {
  return [{ deviceId, curve }, ...prefs.filter((p) => p.deviceId !== deviceId)]
}

export function curveForDevice(prefs: PenDevicePrefs[], deviceId: string): PressureCurve {
  return prefs.find((p) => p.deviceId === deviceId)?.curve ?? DEFAULT_CURVE
}
