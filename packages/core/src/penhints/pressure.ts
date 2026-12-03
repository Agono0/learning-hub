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

/** Rule 3: 0.4 times the base at no pressure, 1.6 times at full pressure. */
export function strokeWidth(
  base: number,
  pressure: number,
  pointerType: PointerKind,
  curve: PressureCurve = DEFAULT_CURVE,
): number {
  if (pointerType !== 'pen') return base
  const p = Number.isFinite(pressure) ? Math.min(1, Math.max(0, pressure)) : 0.5
  return base * (0.4 + 1.2 * Math.pow(p, CURVE_EXPONENT[curve]))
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
