/**
 * Pen settings (spec 18/32 PEN-001, PEN-003, PEN-006 and PEN-007). Pure model: no canvas, no DOM, no clock.
 *
 * One record per device holds what a stylus needs: the pressure curve (three presets and a custom
 * slider, PEN-001 rule 1), optional tilt shading (rule 2), the writing hand (rule 3), the smoothing
 * level per tool (PEN-003), whether hover shows a preview (PEN-006) and how a finger or a mouse sets
 * width (PEN-007). The pressure presets and their per-device storage already live in `penhints`; this
 * file adds what that file lacks and calls into it rather than copying it.
 */
import { simplifyStroke, type InkPoint } from './index'
import {
  DEFAULT_CURVE,
  curveForDevice,
  saveCurve,
  strokeWidth,
  type PenDevicePrefs,
  type PointerKind,
  type PressureCurve,
} from '../penhints/pressure'

export type CurveChoice = PressureCurve | 'custom'
export type PenHand = 'left' | 'right'
export type SmoothTool = 'pen' | 'highlighter'
/** PEN-007 rules 1 and 2: constant width is the default; speed width is an option. */
export type FingerWidthMode = 'constant' | 'speed'

/** PEN-003 rule 1: levels 0 to 5, a proposal in the spec. */
export const SMOOTHING_LEVELS = [0, 1, 2, 3, 4, 5] as const
export type SmoothingLevel = (typeof SMOOTHING_LEVELS)[number]
/** Page units of Ramer-Douglas-Peucker tolerance per level. Level 0 is raw input (rule 2). */
const EPSILON_PER_LEVEL = 0.35
export const CUSTOM_EXPONENT_MIN = 0.4
export const CUSTOM_EXPONENT_MAX = 2
export const CUSTOM_EXPONENT_DEFAULT = 1

export interface PenExtras {
  curve: CurveChoice
  /** Exponent used when `curve` is `custom`. */
  customExponent: number
  tilt: boolean
  hand: PenHand
  smoothing: Record<SmoothTool, SmoothingLevel>
  hover: boolean
  fingerWidth: FingerWidthMode
}

export interface PenSettings extends PenExtras {
  deviceId: string
}

/** What is stored under `prefs.pen`: the existing per-device curve list plus one extras record per device. */
export interface PenStore {
  v: 1
  curves: PenDevicePrefs[]
  devices: Record<string, PenExtras>
}

export const DEFAULT_PEN_EXTRAS: PenExtras = {
  curve: DEFAULT_CURVE,
  customExponent: CUSTOM_EXPONENT_DEFAULT,
  tilt: false,
  hand: 'right',
  smoothing: { pen: 2, highlighter: 0 },
  hover: true,
  fingerWidth: 'constant',
}

export function emptyPenStore(): PenStore {
  return { v: 1, curves: [], devices: {} }
}

const clamp = (n: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, n))

function level(raw: unknown, fallback: SmoothingLevel): SmoothingLevel {
  return typeof raw === 'number' && Number.isInteger(raw) && raw >= 0 && raw <= 5
    ? (raw as SmoothingLevel)
    : fallback
}

/** Clean one stored extras record: anything unknown falls back to the default, and nothing throws. */
export function cleanExtras(raw: unknown): PenExtras {
  const d = DEFAULT_PEN_EXTRAS
  if (!raw || typeof raw !== 'object') return { ...d, smoothing: { ...d.smoothing } }
  const r = raw as Partial<Record<keyof PenExtras, unknown>>
  const sm = (r.smoothing && typeof r.smoothing === 'object' ? r.smoothing : {}) as Record<
    string,
    unknown
  >
  const exp = typeof r.customExponent === 'number' && Number.isFinite(r.customExponent)
  return {
    curve:
      r.curve === 'light' || r.curve === 'normal' || r.curve === 'firm' || r.curve === 'custom'
        ? r.curve
        : d.curve,
    customExponent: exp
      ? clamp(r.customExponent as number, CUSTOM_EXPONENT_MIN, CUSTOM_EXPONENT_MAX)
      : d.customExponent,
    tilt: r.tilt === true,
    hand: r.hand === 'left' ? 'left' : 'right',
    smoothing: {
      pen: level(sm.pen, d.smoothing.pen),
      highlighter: level(sm.highlighter, d.smoothing.highlighter),
    },
    hover: r.hover !== false,
    fingerWidth: r.fingerWidth === 'speed' ? 'speed' : 'constant',
  }
}

/** Read the stored blob. A missing, malformed or other-version blob is an empty store (never throws). */
export function parsePenStore(raw: string | null): PenStore {
  if (!raw) return emptyPenStore()
  try {
    const p = JSON.parse(raw) as Partial<PenStore> | null
    if (!p || p.v !== 1) return emptyPenStore()
    const curves = Array.isArray(p.curves)
      ? p.curves.filter(
          (c): c is PenDevicePrefs =>
            !!c &&
            typeof c.deviceId === 'string' &&
            (c.curve === 'light' || c.curve === 'normal' || c.curve === 'firm'),
        )
      : []
    const devices: Record<string, PenExtras> = {}
    if (p.devices && typeof p.devices === 'object')
      for (const [id, v] of Object.entries(p.devices)) devices[id] = cleanExtras(v)
    return { v: 1, curves, devices }
  } catch {
    return emptyPenStore()
  }
}

export function serializePenStore(store: PenStore): string {
  return JSON.stringify(store)
}

/** PEN-001 rule 6: settings are per device. Another device never sees this device's record. */
export function settingsForDevice(store: PenStore, deviceId: string): PenSettings {
  const extras = cleanExtras(store.devices[deviceId])
  const preset = curveForDevice(store.curves, deviceId)
  // A stored preset curve wins over the default only when the extras do not already say custom.
  const curve: CurveChoice =
    extras.curve === 'custom' ? 'custom' : store.devices[deviceId] ? extras.curve : preset
  return { ...extras, curve, deviceId }
}

export function saveSettings(store: PenStore, next: PenSettings): PenStore {
  const { deviceId, ...extras } = next
  const cleaned = cleanExtras(extras)
  const curves =
    cleaned.curve === 'custom' ? store.curves : saveCurve(store.curves, deviceId, cleaned.curve)
  return { v: 1, curves, devices: { ...store.devices, [deviceId]: cleaned } }
}

/** PEN-001 rule 1: the width a pen stroke gets at this pressure, from a preset or the custom exponent. */
export function penWidth(
  settings: PenExtras,
  base: number,
  pressure: number,
  pointerType: PointerKind,
): number {
  if (pointerType !== 'pen') return base
  if (settings.curve !== 'custom') return strokeWidth(base, pressure, pointerType, settings.curve)
  const p = Number.isFinite(pressure) ? clamp(pressure, 0, 1) : 0.5
  return base * (0.4 + 1.2 * Math.pow(p, settings.customExponent))
}

/** PEN-001 rule 2: a pen held flat shades wider and lighter. 0 degrees is upright, 90 is flat. */
export function tiltOpacity(settings: PenExtras, tiltDegrees: number): number {
  if (!settings.tilt || !Number.isFinite(tiltDegrees)) return 1
  return 1 - 0.4 * (clamp(Math.abs(tiltDegrees), 0, 90) / 90)
}

/** PEN-007 rules 1 and 2: width for a finger or a mouse. Speed (page units per ms) thins fast strokes. */
export function fingerWidth(
  settings: PenExtras,
  base: number,
  speed: number,
  pointerType: PointerKind,
): number {
  if (pointerType === 'pen' || settings.fingerWidth !== 'speed' || !Number.isFinite(speed))
    return base
  return base * clamp(1.4 - 0.8 * clamp(speed, 0, 2), 0.6, 1.4)
}

/** PEN-003 rule 1 and 2: tolerance for a level. Level 0 is 0, which `simplifyStroke` treats as raw. */
export function smoothingEpsilon(lvl: SmoothingLevel): number {
  return lvl * EPSILON_PER_LEVEL
}

/**
 * PEN-003 rule 3: smoothing is applied to a copy for display and for the stored form. The raw array
 * passed in is never changed, and level 0 returns the points as they came.
 */
export function smoothPoints(points: readonly InkPoint[], lvl: SmoothingLevel): InkPoint[] {
  return simplifyStroke(points, smoothingEpsilon(lvl))
}

/** PEN-006 rule 5 and 4: the hover ring is drawn only when the setting is on; motion follows the system. */
export function hoverEnabled(settings: PenExtras, reducedMotion: boolean) {
  return { enabled: settings.hover, reducedMotion }
}
