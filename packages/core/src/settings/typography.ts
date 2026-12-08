/**
 * Reading typography (spec 13, settings > study; the reader's own controls).
 *
 * Six of these are choices the reading surface paints with and one is a floor under every size on
 * screen. They live in one module because they are one decision: how the reading text is set. Each
 * resolves to a custom property on `<html>` (see `settings/appearance.ts`), and `globals.css` is the
 * only consumer, so a stored value reaches the surface through the same path as the font scale.
 *
 * A missing or unknown value resolves to the default rather than to nothing: a settings row that was
 * never written must not leave the reading text at `undefined`.
 */

export const READING_LEADING = ['default', 'tight', 'normal', 'loose'] as const
export type ReadingLeading = (typeof READING_LEADING)[number]

export const READING_MEASURE = ['full', 'narrow', 'normal', 'wide'] as const
export type ReadingMeasure = (typeof READING_MEASURE)[number]

export const READING_ALIGN = ['start', 'justify'] as const
export type ReadingAlign = (typeof READING_ALIGN)[number]

export const LETTER_SPACING = ['normal', 'wide', 'wider'] as const
export type LetterSpacing = (typeof LETTER_SPACING)[number]

export const PARAGRAPH_SPACING = ['default', 'tight', 'normal', 'loose'] as const
export type ParagraphSpacing = (typeof PARAGRAPH_SPACING)[number]

export const HYPHENATION = ['manual', 'auto'] as const
export type Hyphenation = (typeof HYPHENATION)[number]

/** The ids this module owns, so a test can prove every one of them is registered and painted. */
export const READING_TYPOGRAPHY_SETTINGS = [
  'study.reading-leading',
  'study.reading-measure',
  'study.reading-align',
  'study.letter-spacing-setting',
  'study.paragraph-spacing-setting',
  'study.hyphenation-preference',
  'appearance.minimum-text-size-floor',
] as const

export type ReadingTypographySetting = (typeof READING_TYPOGRAPHY_SETTINGS)[number]

/** The custom properties the resolver writes for these settings, in the order it writes them. */
export const READING_TYPOGRAPHY_PROPERTIES = [
  '--lh-reading-leading',
  '--lh-reading-measure',
  '--lh-reading-align',
  '--lh-letter-spacing',
  '--lh-para-spacing',
  '--lh-hyphens',
  '--lh-min-font-size',
] as const

const LEADING: Record<ReadingLeading, string> = {
  default: 'inherit',
  tight: '1.35',
  normal: '1.6',
  loose: '1.85',
}
const MEASURE: Record<ReadingMeasure, string> = {
  full: 'none',
  narrow: '58ch',
  normal: '68ch',
  wide: '80ch',
}
const ALIGN: Record<ReadingAlign, string> = { start: 'start', justify: 'justify' }
const TRACKING: Record<LetterSpacing, string> = {
  normal: 'normal',
  wide: '0.02em',
  wider: '0.05em',
}
const PARAGRAPH: Record<ParagraphSpacing, string> = {
  default: 'inherit',
  tight: '0.6em',
  normal: '1em',
  loose: '1.6em',
}
const HYPHENS: Record<Hyphenation, string> = { manual: 'manual', auto: 'auto' }

/** The largest floor the row offers; a stored number above it is clamped, not trusted. */
export const MIN_TEXT_FLOOR_MAX_PX = 24

export interface TypographyInput {
  readingLeading?: unknown
  readingMeasure?: unknown
  readingAlign?: unknown
  letterSpacing?: unknown
  paragraphSpacing?: unknown
  hyphenation?: unknown
  minTextFloorPx?: unknown
}

function pick<T extends string>(value: unknown, allowed: readonly T[], fallback: T): T {
  return typeof value === 'string' && (allowed as readonly string[]).includes(value)
    ? (value as T)
    : fallback
}

/** A stored floor is a whole number of pixels between 0 and the row's maximum; anything else is 0. */
export function normalizeMinTextFloor(value: unknown): number {
  const n = typeof value === 'number' ? value : Number(value)
  if (!Number.isFinite(n) || n <= 0) return 0
  return Math.min(MIN_TEXT_FLOOR_MAX_PX, Math.round(n))
}

/** The custom properties the reading surface paints with. */
export function resolveTypography(input: TypographyInput): Record<string, string> {
  return {
    '--lh-reading-leading': LEADING[pick(input.readingLeading, READING_LEADING, 'default')],
    '--lh-reading-measure': MEASURE[pick(input.readingMeasure, READING_MEASURE, 'normal')],
    '--lh-reading-align': ALIGN[pick(input.readingAlign, READING_ALIGN, 'start')],
    '--lh-letter-spacing': TRACKING[pick(input.letterSpacing, LETTER_SPACING, 'normal')],
    '--lh-para-spacing': PARAGRAPH[pick(input.paragraphSpacing, PARAGRAPH_SPACING, 'default')],
    '--lh-hyphens': HYPHENS[pick(input.hyphenation, HYPHENATION, 'manual')],
    '--lh-min-font-size': `${normalizeMinTextFloor(input.minTextFloorPx)}px`,
  }
}
