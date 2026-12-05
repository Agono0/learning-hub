/**
 * Reading page themes (spec 18/07 RAX-006, RAX-008).
 *
 * Four themes and an e-ink mode, each a fixed set of colours rather than a tint of the app's own. The
 * contrast floors are checked here, not in the eye of whoever changes a hex: body text is AAA against the
 * page, muted text and links are AA, and the ink layer's stroke colour stays above the UI floor on every
 * page so a drawing never disappears into a dark or sepia background. Pure, so the numbers are testable.
 */
import { contrastRatio } from '../pages/accent'
import { CONTRAST_THRESHOLDS } from '../a11y/wcag'

export type ReadingThemeId = 'light' | 'sepia' | 'dark' | 'contrast' | 'eink'

export interface ReadingTheme {
  id: ReadingThemeId
  /** Catalog key for the theme's name, so the picker follows the interface language. */
  nameKey: string
  background: string
  text: string
  muted: string
  link: string
  /** The highlight wash behind a quote; the quote's own text keeps `text` contrast. */
  highlight: string
  /** The colour ink is drawn in on this page. */
  ink: string
  /** True for the modes that must not animate or smooth-scroll. */
  still: boolean
}

export const READING_THEMES: Readonly<Record<ReadingThemeId, ReadingTheme>> = {
  light: {
    id: 'light',
    nameKey: 'l6.reader.theme.light',
    background: '#ffffff',
    text: '#111111',
    muted: '#4a4a4a',
    link: '#1a4fa0',
    highlight: '#fff2a8',
    ink: '#111111',
    still: false,
  },
  sepia: {
    id: 'sepia',
    nameKey: 'l6.reader.theme.sepia',
    background: '#f4ecd8',
    text: '#2b2118',
    muted: '#5a4a3a',
    link: '#7a4a10',
    highlight: '#e8d9a8',
    ink: '#2b2118',
    still: false,
  },
  dark: {
    id: 'dark',
    nameKey: 'l6.reader.theme.dark',
    background: '#12151a',
    text: '#f2f4f7',
    muted: '#c3c9d2',
    link: '#9cc4ff',
    highlight: '#3a3a12',
    ink: '#f2f4f7',
    still: false,
  },
  contrast: {
    id: 'contrast',
    nameKey: 'l6.reader.theme.contrast',
    background: '#000000',
    text: '#ffffff',
    muted: '#ffffff',
    link: '#ffe066',
    highlight: '#333300',
    ink: '#ffffff',
    still: false,
  },
  eink: {
    id: 'eink',
    nameKey: 'l6.reader.theme.eink',
    background: '#ffffff',
    text: '#000000',
    muted: '#000000',
    link: '#000000',
    highlight: '#dddddd',
    ink: '#000000',
    still: true,
  },
}

/** The theme for a stored id, falling back to light rather than to nothing. */
export function readingTheme(id: string | null | undefined): ReadingTheme {
  if (id && id in READING_THEMES) return READING_THEMES[id as ReadingThemeId]
  return READING_THEMES.light
}

export interface ThemeContrast {
  text: number
  muted: number
  link: number
  ink: number
  /** True when every pair meets its floor. */
  ok: boolean
}

/** The measured ratios of one theme, against the floors the spec sets. */
export function themeContrast(theme: ReadingTheme): ThemeContrast {
  const text = contrastRatio(theme.text, theme.background)
  const muted = contrastRatio(theme.muted, theme.background)
  const link = contrastRatio(theme.link, theme.background)
  const ink = contrastRatio(theme.ink, theme.background)
  return {
    text,
    muted,
    link,
    ink,
    ok:
      text >= CONTRAST_THRESHOLDS.AAA_NORMAL &&
      muted >= CONTRAST_THRESHOLDS.AA_NORMAL &&
      link >= CONTRAST_THRESHOLDS.AA_NORMAL &&
      ink >= CONTRAST_THRESHOLDS.AA_UI_COMPONENT,
  }
}

/** Every theme in picker order. */
export function readingThemeList(): ReadingTheme[] {
  return (['light', 'sepia', 'dark', 'contrast', 'eink'] as const).map((id) => READING_THEMES[id])
}
