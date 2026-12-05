/**
 * Fonts for Arabic reading (spec 18/37 VRT-004).
 *
 * Two rules carry this module. A font that has no Arabic in it is never applied to Arabic text, because the fallback
 * that follows is a different typeface on every device and the page stops looking like a page. And the Arabic size
 * scale is its own: Arabic at the size that suits Latin is small, since its letters are shorter and carry marks above
 * and below the line, so one shared scale would make every Arabic reader reach for the zoom control.
 *
 * Licence facts are recorded per font because a bundled font is a distribution question, not a style question.
 */

/** Where a face comes from: the platform, the bundle, or a download under a cap. */
type FontSource = 'system' | 'bundled' | 'download'
export type Script = 'arabic' | 'latin'

export interface ArabicFont {
  id: string
  labelKey: string
  /** The licence the font ships under, or `system` for a face the platform provides. */
  licence: string
  source: FontSource
  scripts: readonly Script[]
  /** Size on disk for a downloadable face, zero for system and bundled. */
  bytes: number
}

export const ARABIC_FONTS: readonly ArabicFont[] = [
  {
    id: 'noto-naskh-arabic',
    labelKey: 'l6.arabicFonts.notoNaskh',
    licence: 'OFL-1.1',
    source: 'bundled',
    scripts: ['arabic', 'latin'],
    bytes: 0,
  },
  {
    id: 'amiri',
    labelKey: 'l6.arabicFonts.amiri',
    licence: 'OFL-1.1',
    source: 'download',
    scripts: ['arabic', 'latin'],
    bytes: 1_400_000,
  },
  {
    id: 'scheherazade-new',
    labelKey: 'l6.arabicFonts.scheherazade',
    licence: 'OFL-1.1',
    source: 'download',
    scripts: ['arabic', 'latin'],
    bytes: 1_800_000,
  },
  {
    id: 'system-arabic',
    labelKey: 'l6.arabicFonts.system',
    licence: 'system',
    source: 'system',
    scripts: ['arabic'],
    bytes: 0,
  },
  {
    id: 'serif-latin',
    labelKey: 'l6.arabicFonts.serif',
    licence: 'system',
    source: 'system',
    scripts: ['latin'],
    bytes: 0,
  },
]

export const MAX_FONT_BYTES = 2 * 1024 * 1024
export const MAX_CACHE_BYTES = 20 * 1024 * 1024

export function fontsFor(script: Script): ArabicFont[] {
  return ARABIC_FONTS.filter((font) => font.scripts.includes(script))
}

export function findFont(id: string): ArabicFont | null {
  return ARABIC_FONTS.find((font) => font.id === id) ?? null
}

/** The face that will render, and why it is not the one that was asked for when it is not. */
interface FontChoice {
  font: ArabicFont
  /** Set when the chosen font could not be used, so the settings panel can say why it moved. */
  noticeKey: string | null
}

/**
 * The font to render with. A Latin only face is refused for Arabic text and the first Arabic face takes over; the
 * notice says so rather than silently changing the reader's choice.
 */
export function chooseFont(id: string, needsArabic: boolean): FontChoice {
  const fallback = fontsFor(needsArabic ? 'arabic' : 'latin')[0]!
  const chosen = findFont(id)
  if (!chosen) return { font: fallback, noticeKey: null }
  if (needsArabic && !chosen.scripts.includes('arabic')) {
    return { font: fallback, noticeKey: 'l6.arabicFonts.latinOnly' }
  }
  return { font: chosen, noticeKey: null }
}

/** Separate scales: the same level is larger for Arabic, and neither scale borrows the other's numbers. */
export const LATIN_SIZES = [14, 16, 18, 20, 22, 24] as const
export const ARABIC_SIZES = [16, 19, 22, 25, 28, 32] as const
export const DEFAULT_SIZE_LEVEL = 2

export function fontSize(script: Script, level: number = DEFAULT_SIZE_LEVEL): number {
  const scale = script === 'arabic' ? ARABIC_SIZES : LATIN_SIZES
  const index = Math.max(0, Math.min(scale.length - 1, Math.round(level)))
  return scale[index]!
}

export const LINE_HEIGHT_DEFAULT = 1.7
export const LINE_HEIGHT_MIN = 1.4
export const LINE_HEIGHT_MAX = 2.2

/** Arabic's marks sit above and below the line, so the floor is higher than Latin's and the default is 1.7. */
export function lineHeight(value: number | undefined): number {
  if (value === undefined || !Number.isFinite(value)) return LINE_HEIGHT_DEFAULT
  return Math.max(LINE_HEIGHT_MIN, Math.min(LINE_HEIGHT_MAX, value))
}

export const PREVIEW_KEY = 'l6.arabicFonts.preview'

export type DownloadPlan =
  | { ok: true; download: boolean; bytes: number }
  | { ok: false; reasonKey: 'l6.arabicFonts.downloadTooBig' | 'l6.arabicFonts.cacheFull' }

/**
 * A downloadable face is fetched on demand under a cap, and never fetched twice when it is already in the cache. A
 * system face is never downloaded at all.
 */
export function planFontDownload(
  font: ArabicFont,
  cachedIds: readonly string[],
  cacheBytes: number,
  limits: { maxFontBytes?: number; maxCacheBytes?: number } = {},
): DownloadPlan {
  if (font.source !== 'download') return { ok: true, download: false, bytes: 0 }
  if (cachedIds.includes(font.id)) return { ok: true, download: false, bytes: 0 }
  if (font.bytes > (limits.maxFontBytes ?? MAX_FONT_BYTES)) {
    return { ok: false, reasonKey: 'l6.arabicFonts.downloadTooBig' }
  }
  if (cacheBytes + font.bytes > (limits.maxCacheBytes ?? MAX_CACHE_BYTES)) {
    return { ok: false, reasonKey: 'l6.arabicFonts.cacheFull' }
  }
  return { ok: true, download: true, bytes: font.bytes }
}
