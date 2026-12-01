/**
 * Reading on an e-ink display (spec 18/07 RAX-008).
 *
 * An e-ink panel repaints slowly and shows a grey ramp instead of colour, so the reader in e-ink mode stops
 * moving: no transitions, no smooth scrolling, no fades, pure black on white. Colour that carried meaning
 * becomes a pattern and a word, because a filled swatch and an empty one look the same in grey. The mode is
 * switched on by hand, never guessed from the user agent or a media query: the same device is often both.
 */
import type { ReadingTheme } from './themes'

/** How a highlight is drawn when it cannot be a colour: four patterns, distinct in grey. */
export type HighlightPattern = 'solid' | 'dots' | 'dashes' | 'double'

/** The annotation kinds a reader colours differently, and so must pattern differently. */
export type HighlightKind = 'highlight' | 'note' | 'bookmark' | 'flag'

const PATTERNS: Readonly<Record<HighlightKind, HighlightPattern>> = {
  highlight: 'solid',
  note: 'dots',
  bookmark: 'dashes',
  flag: 'double',
}

/** The pattern a kind is drawn with, so colour is never the only signal. */
export function highlightPattern(kind: HighlightKind): HighlightPattern {
  return PATTERNS[kind]
}

/** The word that goes beside the pattern, for the legend and the margin. */
export const HIGHLIGHT_KIND_KEYS: Readonly<Record<HighlightKind, string>> = {
  highlight: 'l6.reader.kind.highlight',
  note: 'l6.reader.kind.note',
  bookmark: 'l6.reader.kind.bookmark',
  flag: 'l6.reader.kind.flag',
}

export type ImageRendering = 'colour' | 'greyscale' | 'greyscale-dither'

export interface ReaderSurfaceStyle {
  /** True when nothing on the page may animate. */
  still: boolean
  scrollBehavior: 'auto' | 'smooth'
  /** The CSS transition shorthand for the page; `none` in e-ink mode. */
  transition: string
  highlight: 'fill' | 'pattern'
  images: ImageRendering
  /** True when every signal is also a shape or a word. */
  signalsHaveShape: boolean
}

export interface EinkOptions {
  theme: ReadingTheme
  /** The stored preference. Nothing else decides this. */
  eink: boolean
  /** The reader's own dithering switch; only matters for images in e-ink mode. */
  dither?: boolean
}

/**
 * The style a reader surface runs with. The theme's own `still` flag (the e-ink theme) and the e-ink
 * preference both turn motion off, so a user who picked the e-ink theme by name gets the same stillness.
 */
export function readerSurfaceStyle({
  theme,
  eink,
  dither = false,
}: EinkOptions): ReaderSurfaceStyle {
  const still = eink || theme.still
  return {
    still,
    scrollBehavior: still ? 'auto' : 'smooth',
    transition: still ? 'none' : 'background-color 150ms ease',
    highlight: still ? 'pattern' : 'fill',
    images: still ? (dither ? 'greyscale-dither' : 'greyscale') : 'colour',
    signalsHaveShape: still,
  }
}

/**
 * Reads the e-ink preference out of stored settings. Absent or unreadable means off: the mode is manual, so
 * a missing value is a reader who never asked for it.
 */
export function einkMode(stored: unknown): boolean {
  return stored === true || stored === 'true'
}

/** The two stored setting keys the reader writes, both device local. */
export const EINK_DITHER_KEY = 'l6.reader.eink.dither'
export const EINK_MODE_KEY = 'l6.reader.eink'
