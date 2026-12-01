/**
 * @file haptic-patterns.ts
 * @description Which haptic each event gets, and how the reader's intensity preference shapes it
 * (spec 16.24 HFB-001).
 *
 * The platform layer in `./haptics` owns the calls: the Tauri plugin on a native shell and the
 * Vibration API on the web. This module owns the map, so a component asks for an event rather than
 * for milliseconds, and the map stays in one place.
 *
 * Rules it keeps: the five events the spec names (success, warning, error, selection, drag snap);
 * patterns use the platform's own feedback styles rather than custom waveforms; and a reader who
 * asks for a lighter or stronger feel shifts every pattern by one step instead of changing the map.
 * The default intensity is `medium` and is exactly the behaviour the app shipped before this
 * module existed, so nothing changes for a reader who never touches the setting.
 *
 * A haptic never carries information on its own: the visual or text twin belongs to the component
 * that fires it, and this module cannot check that.
 */

/** The events a haptic is allowed to mark (HFB-001.1). */
export type HapticEvent = 'success' | 'warning' | 'error' | 'selection' | 'drag-snap'

/** How strong the reader wants every haptic (HFB-001.4). */
export type HapticIntensity = 'light' | 'medium' | 'heavy'

/** The platform's own impact styles, which both the Tauri plugin and the web path accept. */
export type ImpactStyle = 'light' | 'medium' | 'heavy'

/**
 * A haptic to play: either an impact at one of the platform's styles, or a vibration pattern of
 * on/off milliseconds where the first number is the on duration.
 */
export type HapticPattern =
  { kind: 'impact'; style: ImpactStyle } | { kind: 'vibrate'; pattern: number[] }

export const HAPTIC_INTENSITIES: readonly HapticIntensity[] = ['light', 'medium', 'heavy']

export const DEFAULT_HAPTIC_INTENSITY: HapticIntensity = 'medium'

/** The five events and the pattern each one plays at the default intensity. */
const BASE_PATTERNS: Record<HapticEvent, HapticPattern> = {
  success: { kind: 'impact', style: 'medium' },
  warning: { kind: 'vibrate', pattern: [40, 60, 40] },
  error: { kind: 'vibrate', pattern: [20, 40, 20] },
  selection: { kind: 'impact', style: 'light' },
  'drag-snap': { kind: 'impact', style: 'light' },
}

export const HAPTIC_EVENTS = Object.keys(BASE_PATTERNS) as readonly HapticEvent[]

/** How far a vibration's on/off durations stretch at each intensity. */
const VIBRATE_SCALE: Record<HapticIntensity, number> = { light: 0.6, medium: 1, heavy: 1.5 }

const STYLE_STEPS: readonly ImpactStyle[] = ['light', 'medium', 'heavy']

/**
 * Reads a stored intensity. Anything that is not one of the three reads as the default, so a bad
 * saved value cannot make the app silent or violent.
 */
export function resolveHapticIntensity(stored: unknown): HapticIntensity {
  return HAPTIC_INTENSITIES.includes(stored as HapticIntensity)
    ? (stored as HapticIntensity)
    : DEFAULT_HAPTIC_INTENSITY
}

function shiftStyle(style: ImpactStyle, steps: number): ImpactStyle {
  const next = STYLE_STEPS.indexOf(style) + steps
  const clamped = Math.min(STYLE_STEPS.length - 1, Math.max(0, next))
  return STYLE_STEPS[clamped]!
}

function scaleDuration(ms: number, scale: number): number {
  return Math.max(1, Math.round(ms * scale))
}

/**
 * The pattern an event plays at a given intensity. At `medium` this is the base pattern unchanged;
 * `light` steps an impact down one style and shortens a vibration, `heavy` steps up and lengthens
 * it, both clamped to what the platform offers.
 */
export function hapticPatternFor(
  event: HapticEvent,
  intensity: HapticIntensity = DEFAULT_HAPTIC_INTENSITY,
): HapticPattern {
  const base = BASE_PATTERNS[event]
  const steps = STYLE_STEPS.indexOf(intensity) - STYLE_STEPS.indexOf(DEFAULT_HAPTIC_INTENSITY)
  if (base.kind === 'impact') return { kind: 'impact', style: shiftStyle(base.style, steps) }
  if (steps === 0) return { kind: 'vibrate', pattern: [...base.pattern] }
  const scale = VIBRATE_SCALE[intensity]
  return { kind: 'vibrate', pattern: base.pattern.map((ms) => scaleDuration(ms, scale)) }
}

/** True when the event is one the map knows, so a caller can reject a stray string. */
export function isHapticEvent(value: unknown): value is HapticEvent {
  return typeof value === 'string' && value in BASE_PATTERNS
}

/** One row of the map at one intensity. */
export interface HapticPreviewRow {
  event: HapticEvent
  intensity: HapticIntensity
  pattern: HapticPattern
}

/** Every event's pattern at every intensity, for a settings preview to read without firing one. */
export function hapticPreview(): HapticPreviewRow[] {
  const rows: HapticPreviewRow[] = []
  for (const event of HAPTIC_EVENTS) {
    for (const intensity of HAPTIC_INTENSITIES) {
      rows.push({ event, intensity, pattern: hapticPatternFor(event, intensity) })
    }
  }
  return rows
}
