/**
 * @file large-marks.ts
 * @description OI-X2 (spec 23, original ideas): large marks and contrast that
 * do not require zooming the whole app (AC-08).
 *
 * Harakat are small, and zooming the whole interface destroys layout. This
 * module computes a mark-only display mode: mark size and spacing scale
 * relative to the base text, the line height is computed to fit so no mark
 * clips or overlaps the line above, and mark contrast is checked against the
 * same ratio as text (the stricter reading of WCAG Contrast Minimum).
 * Preferences are remembered per device.
 *
 * Pure, no I/O. Font metrics come from the caller's font test.
 */

/** Per-device mark display preferences. */
export interface MarkDisplayPrefs {
  /** Mark scale relative to the base text, 1 is the default. */
  markScale: number
  /** Mark color, hex #rrggbb. */
  markColor: string
  /** Background the marks render against, hex #rrggbb. */
  background: string
  /** Extra text spacing in em, when the platform's spacing setting asks for it. */
  textSpacingEm: number
  lineHeightMode: 'auto' | 'fixed'
  /** The fixed line height in px when lineHeightMode is 'fixed'. */
  fixedLineHeightPx?: number
}

export const DEFAULT_MARK_PREFS: MarkDisplayPrefs = {
  markScale: 1,
  markColor: '#111111',
  background: '#ffffff',
  textSpacingEm: 0,
  lineHeightMode: 'auto',
}

/** What the font can do, measured by the font test before the mode is offered. */
export interface FontMarkCapability {
  fontId: string
  /** The largest scale at which marks still attach to the right base without clipping. */
  maxSupportedScale: number
  testedCases: string[]
}

/** Font metrics at mark scale 1, in px for the chosen base font size. */
export interface MarkFontMetrics {
  ascentPx: number
  descentPx: number
  /** How far above the ascent the tallest mark reaches at scale 1. */
  markRaisePx: number
  /** The tallest mark's own height at scale 1. */
  markHeightPx: number
}

/**
 * The line height the marks need at `markScale`: the mark's overshoot above
 * the ascent grows with the scale, and the line box must contain it so no
 * mark clips or crosses into the line above (AC-08).
 */
export function minMarkLineHeightPx(metrics: MarkFontMetrics, markScale: number): number {
  const overshoot = (metrics.markRaisePx + metrics.markHeightPx) * markScale
  return metrics.ascentPx + metrics.descentPx + overshoot
}

export interface MarkLayout {
  lineHeightPx: number
  markScale: number
  /** True when the line box cannot contain the marks (fixed mode too small). */
  clips: boolean
  /** True when marks would cross into the line above. */
  overlapsLineAbove: boolean
}

/**
 * Lays the marks out for `prefs`. Auto mode grows the line height with the
 * scale; fixed mode reports clipping instead of silently shrinking the marks.
 */
export function layoutMarks(metrics: MarkFontMetrics, prefs: MarkDisplayPrefs): MarkLayout {
  const required = minMarkLineHeightPx(metrics, prefs.markScale)
  if (prefs.lineHeightMode === 'fixed' && prefs.fixedLineHeightPx !== undefined) {
    const fits = prefs.fixedLineHeightPx >= required
    return {
      lineHeightPx: prefs.fixedLineHeightPx,
      markScale: prefs.markScale,
      clips: !fits,
      overlapsLineAbove: !fits,
    }
  }
  const natural = metrics.ascentPx + metrics.descentPx
  return {
    lineHeightPx: Math.max(natural, required),
    markScale: prefs.markScale,
    clips: false,
    overlapsLineAbove: false,
  }
}

/** Clamps a requested scale to what the font test passed. */
export function clampMarkScale(
  capability: FontMarkCapability,
  requestedScale: number,
): { markScale: number; clamped: boolean } {
  const markScale = Math.min(Math.max(requestedScale, 1), capability.maxSupportedScale)
  return { markScale, clamped: markScale !== requestedScale }
}

/** WCAG relative luminance of #rrggbb. */
export function markLuminance(hex: string): number {
  const value = hex.replace('#', '')
  const channel = (i: number) => {
    const c = parseInt(value.slice(i, i + 2), 16) / 255
    return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4
  }
  return 0.2126 * channel(0) + 0.7152 * channel(2) + 0.0722 * channel(4)
}

/** The WCAG contrast ratio between two #rrggbb colors, 1 to 21. */
export function markContrastRatio(a: string, b: string): number {
  const la = markLuminance(a)
  const lb = markLuminance(b)
  const [hi, lo] = la >= lb ? [la, lb] : [lb, la]
  return (hi + 0.05) / (lo + 0.05)
}

/** Marks count as text (the stricter reading): the ratio must meet 4.5:1. */
export const MARK_MIN_CONTRAST = 4.5

export function markContrastOk(markColor: string, background: string): boolean {
  return markContrastRatio(markColor, background) >= MARK_MIN_CONTRAST
}

/**
 * The worst cases the preview panel renders before the user commits: shadda
 * plus vowel, a mark on a narrow letter, and stacked marks (AC-08).
 */
export const WORST_CASE_MARK_SAMPLES = [
  { id: 'shadda-plus-vowel', text: 'شَّ' },
  { id: 'narrow-letter', text: 'بِ' },
  { id: 'stacked-marks', text: 'لَّا' },
] as const

/** The full per-device settings record. */
export interface DeviceMarkSettings extends MarkDisplayPrefs {
  userId: string
  deviceId: string
}
