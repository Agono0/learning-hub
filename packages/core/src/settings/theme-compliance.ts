/**
 * Which palettes meet the user's chosen contrast level (ACC-022, THM-001 rule 2).
 *
 * The thresholds are the verified ones in `a11y/wcag` (AA normal 4.5, AA large
 * 3.0, AAA normal 7.0, AAA large 4.5, and 3.0 for non-text at both levels). This
 * module does not restate them: it asks `checkWcagContrast`, so a change to the
 * verified table reaches the theme picker without a second edit.
 *
 * It answers the two questions the picker needs:
 *
 * - For one palette: which surfaces fail at the chosen level, by name, so a
 *   theme that cannot meet AAA is marked with the areas that failed rather than
 *   a bare cross (ACC-022 rule 3).
 * - For the whole set: which palettes pass, which fail, and what each failing
 *   one failed on.
 *
 * Non-text boundaries are checked at 3.0 whatever the level, because WCAG 2.2
 * has no AAA split for them. That is also where the dark palettes in this repo
 * currently fall short, which the marks will show honestly instead of hiding.
 */

import { checkWcagContrast } from '../a11y/wcag'
import { contrastRatio, type Rgb } from '../design-tokens'

/** The two levels a person can choose (ACC-022). */
export const CONTRAST_LEVELS = ['AA', 'AAA'] as const
export type ContrastLevel = (typeof CONTRAST_LEVELS)[number]

export const DEFAULT_CONTRAST_LEVEL: ContrastLevel = 'AA'

/**
 * Palettes store hex; the verified ratio function takes channels. Anything that
 * is not a six-digit hex is treated as unusable, which the caller reports as a
 * failure rather than as a pass.
 */
export function hexToRgb(hex: string | undefined): Rgb | null {
  const match = /^#?([0-9a-f]{6})$/i.exec((hex ?? '').trim())
  if (!match) return null
  const value = parseInt(match[1], 16)
  return { r: (value >> 16) & 255, g: (value >> 8) & 255, b: value & 255 }
}

export function normalizeContrastLevel(v: unknown): ContrastLevel {
  return v === 'AAA' ? 'AAA' : 'AA'
}

/** A pair of tokens the palette has to keep legible, and what kind of pair it is. */
export interface ContrastPair {
  /** Name used in the failing list and in the UI mark. */
  id: string
  /** Foreground token name. */
  fg: string
  /** Background token name. */
  bg: string
  /** Large text clears the lower threshold (ACC-022 rule 1). */
  large?: boolean
  /** A boundary, icon or control edge: always 3.0 (ACC-022 rule 2). */
  ui?: boolean
}

/**
 * The pairs a palette owns and must satisfy.
 *
 * Only palette tokens appear here on purpose. The text colours (`--text`,
 * `--text-muted`) live in the light and dark blocks of globals.css, not in the
 * palette, so a picker that marked a palette on them would be measuring a
 * combination the palette does not decide; the design-token contrast test covers
 * those pairs where both halves are known.
 */
export const PALETTE_CONTRAST_PAIRS: readonly ContrastPair[] = [
  { id: 'border-on-bg', fg: '--hub-border', bg: '--hub-bg', ui: true },
  { id: 'border-strong-on-bg', fg: '--hub-border-strong', bg: '--hub-bg', ui: true },
  { id: 'border-strong-on-panel-2', fg: '--hub-border-strong', bg: '--hub-panel-2', ui: true },
  { id: 'accent-on-bg', fg: '--ac-strong', bg: '--hub-bg', large: true },
  { id: 'accent-on-panel-2', fg: '--ac-strong', bg: '--hub-panel-2', large: true },
  { id: 'accent-mid-on-bg', fg: '--ac-mid', bg: '--hub-bg', ui: true },
]

export interface PairResult {
  id: string
  fg: string
  bg: string
  ratio: number
  required: number
  passes: boolean
}

export interface PaletteCompliance {
  /** Palette id, or whatever the caller keyed it by. */
  palette: string
  level: ContrastLevel
  passes: boolean
  /** The pairs that failed, with the ratio each reached, so the mark can name them. */
  failing: PairResult[]
  /** Every pair measured, for a details view or a test. */
  checked: PairResult[]
}

/** The threshold a pair has to reach at a level, read from the verified table. */
export function requiredRatio(
  level: ContrastLevel,
  pair: Pick<ContrastPair, 'large' | 'ui'>,
): number {
  if (pair.ui) return 3
  if (pair.large) return level === 'AAA' ? 4.5 : 3
  return level === 'AAA' ? 7 : 4.5
}

/**
 * Measure one palette. A missing token is reported as a failure rather than
 * skipped: a palette that does not define a pair cannot claim to pass it.
 */
export function checkPalette(
  paletteId: string,
  tokens: Record<string, string | undefined>,
  level: ContrastLevel = DEFAULT_CONTRAST_LEVEL,
): PaletteCompliance {
  const checked: PairResult[] = PALETTE_CONTRAST_PAIRS.map((pair) => {
    const fgRgb = hexToRgb(tokens[pair.fg])
    const bgRgb = hexToRgb(tokens[pair.bg])
    const required = requiredRatio(level, pair)
    if (!fgRgb || !bgRgb) {
      return { id: pair.id, fg: pair.fg, bg: pair.bg, ratio: 0, required, passes: false }
    }
    const ratio = Math.round(contrastRatio(fgRgb, bgRgb) * 100) / 100
    const passes = pair.ui
      ? checkWcagContrast(ratio, 'AA', { isUiComponent: true })
      : checkWcagContrast(ratio, level, { isLargeText: pair.large === true })
    return { id: pair.id, fg: pair.fg, bg: pair.bg, ratio, required, passes }
  })
  const failing = checked.filter((c) => !c.passes)
  return { palette: paletteId, level, passes: failing.length === 0, failing, checked }
}

/** Every palette measured at one level, which is what the picker lists. */
export function complianceMarks(
  palettes: Record<string, Record<string, string | undefined>>,
  level: ContrastLevel = DEFAULT_CONTRAST_LEVEL,
): PaletteCompliance[] {
  return Object.entries(palettes).map(([id, tokens]) => checkPalette(id, tokens, level))
}

/** The palettes that pass at the level, in the order they were given. */
export function passingPalettes(marks: readonly PaletteCompliance[]): string[] {
  return marks.filter((m) => m.passes).map((m) => m.palette)
}
