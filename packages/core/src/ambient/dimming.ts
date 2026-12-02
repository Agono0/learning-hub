/**
 * Brightness and night dimming for the ambient screen (AMB-1105).
 *
 * Dimming lowers what the screen draws. It never touches the device brightness:
 * the app cannot change the system setting reliably on every platform, so this
 * module only produces colours.
 *
 * The curve is linear in perceptual lightness (CIE L*), not in RGB channels, so
 * a step of dimming looks like a step. Dimming stops at a 3:1 contrast floor:
 * the clock keeps its contrast and only the surrounding surface dims further.
 */

/** Default night window, in minutes from midnight (rule 2). */
export const DEFAULT_NIGHT_SCHEDULE = { startMinutes: 22 * 60, endMinutes: 6 * 60 } as const

export interface NightSchedule {
  startMinutes: number
  endMinutes: number
}

export const DIM_LIMITS = {
  /** The clock never drops below this contrast ratio against its background (rule 3). */
  contrastFloor: 3,
  /** One extra step after this long with no interaction (rule 4). */
  idleStepAfterMs: 90 * 60_000,
  /** Any input restores full brightness over this long (rule 5). */
  restoreMs: 400,
  /** The extra step added after the idle period. */
  idleStep: 0.15,
  /** Hard ceiling on dimming, whatever the slider says. */
  maxDim: 0.6,
} as const

/** Dimming never changes the device brightness (rule 1). */
export const DIM_TOUCHES_SYSTEM_BRIGHTNESS = false

export type Rgb = readonly [number, number, number]

function clamp01(v: number): number {
  return Math.min(1, Math.max(0, v))
}

/** sRGB channel (0..255) to linear light. */
export function srgbToLinear(channel: number): number {
  const c = clamp01(channel / 255)
  return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4
}

/** Linear light back to an sRGB channel (0..255). */
export function linearToSrgb(linear: number): number {
  const c = clamp01(linear)
  const s = c <= 0.0031308 ? c * 12.92 : 1.055 * c ** (1 / 2.4) - 0.055
  return Math.round(clamp01(s) * 255)
}

/** Relative luminance (WCAG). */
export function relativeLuminance(rgb: Rgb): number {
  const [r, g, b] = rgb.map(srgbToLinear) as [number, number, number]
  return 0.2126 * r + 0.7152 * g + 0.0722 * b
}

/** Contrast ratio between two colours, 1..21. */
export function contrastRatio(a: Rgb, b: Rgb): number {
  const la = relativeLuminance(a)
  const lb = relativeLuminance(b)
  const lighter = Math.max(la, lb)
  const darker = Math.min(la, lb)
  return (lighter + 0.05) / (darker + 0.05)
}

/** CIE L* of a colour, 0..100. */
export function lightnessLStar(rgb: Rgb): number {
  const y = relativeLuminance(rgb)
  return y > 0.008856 ? 116 * Math.cbrt(y) - 16 : 903.3 * y
}

/**
 * Dims a colour by lowering its L* by `level` (0..1), keeping its hue and
 * chroma ratios. This is the perceptual curve rule 7 asks for.
 */
export function dimColor(rgb: Rgb, level: number): Rgb {
  const l = lightnessLStar(rgb)
  if (l <= 0) return [0, 0, 0]
  const target = l * (1 - clamp01(level))
  const targetY = target > 8 ? ((target + 16) / 116) ** 3 : target / 903.3
  const currentY = relativeLuminance(rgb)
  if (currentY <= 0) return [0, 0, 0]
  const scale = targetY / currentY
  const [r, g, b] = rgb.map(srgbToLinear) as [number, number, number]
  return [linearToSrgb(r * scale), linearToSrgb(g * scale), linearToSrgb(b * scale)]
}

export interface DimRequest {
  /** Colour of the clock text. */
  clock: Rgb
  /** Colour of the surface behind it. */
  surface: Rgb
  /** What the user asked for, 0..1. */
  level: number
  /** True while a session with the keep-awake setting is running (rule 6). */
  keepAwake: boolean
}

export interface DimResult {
  clock: Rgb
  surface: Rgb
  /** The level actually applied. */
  level: number
  /** True when the clock was held back to keep the contrast floor. */
  floored: boolean
}

/** Applies a dim level without letting the clock fall under the contrast floor. */
export function dimSurfaces(req: DimRequest): DimResult {
  if (req.keepAwake) {
    return { clock: req.clock, surface: req.surface, level: 0, floored: false }
  }
  const level = Math.min(clamp01(req.level), DIM_LIMITS.maxDim)
  const clock = dimColor(req.clock, level)
  const surface = dimColor(req.surface, level)
  if (contrastRatio(clock, surface) >= DIM_LIMITS.contrastFloor) {
    return { clock, surface, level, floored: false }
  }
  // Below the floor the clock keeps its contrast and only the surface dims.
  return { clock: req.clock, surface, level, floored: true }
}

/** True inside the night window, which may wrap midnight. */
export function inNightWindow(
  minutesOfDay: number,
  schedule: NightSchedule = DEFAULT_NIGHT_SCHEDULE,
): boolean {
  const m = ((Math.round(minutesOfDay) % 1440) + 1440) % 1440
  const { startMinutes, endMinutes } = schedule
  if (startMinutes === endMinutes) return false
  return startMinutes < endMinutes
    ? m >= startMinutes && m < endMinutes
    : m >= startMinutes || m < endMinutes
}

export interface DimLevelRequest {
  /** Local minutes from midnight. */
  minutesOfDay: number
  schedule?: NightSchedule
  /** True when the user's circadian settings drive the window instead (rule 2). */
  circadianOn?: boolean
  /** Night factor from the circadian simulation, 0..1, when it is on. */
  circadianNight?: number
  /** Milliseconds since the last input. */
  idleMs: number
  keepAwake: boolean
  /** The user's slider, 0..1. */
  maxDim?: number
}

/** The dim level the screen should be drawing right now. */
export function targetDimLevel(req: DimLevelRequest): number {
  if (req.keepAwake) return 0
  const cap = Math.min(req.maxDim ?? DIM_LIMITS.maxDim, DIM_LIMITS.maxDim)
  let level: number
  if (req.circadianOn) {
    level = clamp01(req.circadianNight ?? 0) * cap
  } else {
    level = inNightWindow(req.minutesOfDay, req.schedule) ? cap : 0
  }
  if (req.idleMs >= DIM_LIMITS.idleStepAfterMs) {
    level = Math.min(level + DIM_LIMITS.idleStep, cap)
  }
  return level
}
