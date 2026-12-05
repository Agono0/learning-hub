/**
 * Tag name normalization and tag color contrast (spec 04.02 PGS-050).
 *
 * Normalization decides UNIQUENESS: two names that normalize to the same key
 * are the same tag, and a second attempt opens the existing entry (rule 1).
 * The display name always keeps the user's exact characters.
 *
 * The contrast check guards rule 7: a tag color must be readable against both
 * themes before it is saved, and a failing color is refused with the measured
 * ratio so the user can see how far off it was.
 */

/** Arabic diacritics (tashkeel) and the tatweel elongation mark. */
const ARABIC_MARKS = /[ً-ْٰـ]/g

/**
 * Alef variants (with hamza above/below, madda, wasla) fold to plain alef;
 * alef maksura folds to ya. Hamza on waw and ya keep their base letters, and
 * teh marbuta folds to ha so feminine forms collide across spellings.
 */
const ARABIC_LETTER_FOLDS: [RegExp, string][] = [
  [/[أإآٱ]/g, 'ا'],
  [/ى/g, 'ي'],
  [/ؤ/g, 'و'],
  [/ئ/g, 'ي'],
  [/ة/g, 'ه'],
]

/**
 * The uniqueness key for a tag name: Unicode case fold, Arabic letter folds,
 * diacritics and tatweel stripped, whitespace collapsed. Never truncates at
 * the first non-ASCII character (rule 4): Arabic names normalize whole.
 */
export function normalizeTagName(name: string): string {
  let key = name.normalize('NFKC').toLowerCase()
  key = key.replace(ARABIC_MARKS, '')
  for (const [pattern, replacement] of ARABIC_LETTER_FOLDS) key = key.replace(pattern, replacement)
  return key.replace(/\s+/g, ' ').trim()
}

/** True when two display names resolve to the same registry entry. */
export function tagNamesCollide(a: string, b: string): boolean {
  return normalizeTagName(a) === normalizeTagName(b)
}

/** Parses #rgb or #rrggbb; throws on anything else. */
export function parseHexColor(hex: string): { r: number; g: number; b: number } {
  const match = /^#([0-9a-f]{3}|[0-9a-f]{6})$/i.exec(hex.trim())
  if (!match) throw new Error(`not a hex color: ${hex}`)
  let digits = match[1]
  if (digits.length === 3)
    digits = digits
      .split('')
      .map((d) => d + d)
      .join('')
  return {
    r: parseInt(digits.slice(0, 2), 16),
    g: parseInt(digits.slice(2, 4), 16),
    b: parseInt(digits.slice(4, 6), 16),
  }
}

/** WCAG relative luminance of an sRGB channel (0-255). */
function channelLuminance(c: number): number {
  const s = c / 255
  return s <= 0.03928 ? s / 12.92 : Math.pow((s + 0.055) / 1.055, 2.4)
}

/** WCAG relative luminance of a #rgb/#rrggbb color. */
export function relativeLuminance(hex: string): number {
  const { r, g, b } = parseHexColor(hex)
  return 0.2126 * channelLuminance(r) + 0.7152 * channelLuminance(g) + 0.0722 * channelLuminance(b)
}

/** WCAG contrast ratio between two colors, 1:1 (identical) to 21:1. */
export function contrastRatio(a: string, b: string): number {
  const la = relativeLuminance(a)
  const lb = relativeLuminance(b)
  const lighter = Math.max(la, lb)
  const darker = Math.min(la, lb)
  return (lighter + 0.05) / (darker + 0.05)
}

/**
 * The app backgrounds a tag chip sits on, one per theme: light surfaces are
 * the near-white neutral steps (n-100 on the calm palette), dark surfaces sit
 * on the hub background #0c0d1b.
 */
export const THEME_BACKGROUNDS = { light: '#f4f4f4', dark: '#0c0d1b' } as const

/**
 * Minimum ratio a tag color must reach against every theme background. This
 * is the WCAG 1.4.11 non-text level: the 4.5:1 text level is unsatisfiable
 * against BOTH a near-white and a near-black background at once (no luminance
 * window exists), so a chip color is checked as a UI component.
 */
export const MIN_TAG_CONTRAST = 3

export type ContrastVerdict =
  | { ok: true; ratio: number }
  | { ok: false; ratio: number; theme: keyof typeof THEME_BACKGROUNDS; minimum: number }

/**
 * Checks a tag color against both themes (rule 7). A passing verdict carries
 * the worst ratio across themes. A failing verdict carries the measured ratio
 * and the theme it failed against, so the caller can refuse with the exact
 * number.
 */
export function checkTagColor(color: string): ContrastVerdict {
  const themes = Object.keys(THEME_BACKGROUNDS) as (keyof typeof THEME_BACKGROUNDS)[]
  let worstTheme = themes[0]
  let worstRatio = Infinity
  for (const theme of themes) {
    const ratio = contrastRatio(color, THEME_BACKGROUNDS[theme])
    if (ratio < worstRatio) {
      worstRatio = ratio
      worstTheme = theme
    }
  }
  const rounded = Math.round(worstRatio * 100) / 100
  if (worstRatio < MIN_TAG_CONTRAST)
    return { ok: false, ratio: rounded, theme: worstTheme, minimum: MIN_TAG_CONTRAST }
  return { ok: true, ratio: rounded }
}
