/**
 * Default reading settings (spec 18/49 WLC-003). The first reading follows the system: theme, text
 * size and language. After three minutes the reader is asked once whether to adjust. Reset (rule 3) is the UI putting
 * the stored choices back and reading these values again.
 */
export interface SystemValues {
  prefersDark: boolean
  /** The root font size the browser reports, in px. 16 is the browser default. */
  rootFontPx: number
  language: string
}

export interface ReadingDefaults {
  theme: 'dark' | 'light'
  /** 1 means the system size. */
  textScale: number
  language: 'en' | 'ar'
}

/** Rule 2 (a proposal in the spec): ask after this long. */
export const ADJUST_PROMPT_AFTER_MS = 3 * 60 * 1000

/** Rule 5: the documented table of where each default comes from. */
export const DEFAULTS_TABLE: readonly { setting: keyof ReadingDefaults; source: string }[] = [
  { setting: 'theme', source: 'prefers-color-scheme' },
  { setting: 'textScale', source: 'root font size' },
  { setting: 'language', source: 'document language' },
]

/** Rule 1. Anything unreadable falls back to a plain default, and an odd root size is clamped. */
export function systemDefaults(sys: SystemValues): ReadingDefaults {
  const px = Number.isFinite(sys.rootFontPx) && sys.rootFontPx > 0 ? sys.rootFontPx : 16
  return {
    theme: sys.prefersDark ? 'dark' : 'light',
    textScale: Math.min(2, Math.max(0.75, Math.round((px / 16) * 100) / 100)),
    language: sys.language.toLowerCase().startsWith('ar') ? 'ar' : 'en',
  }
}

/** Rule 2: true once, after three minutes of reading, and never again after it was shown. */
export function shouldPromptAdjust(
  startedAtMs: number | null,
  nowMs: number,
  alreadyPrompted: boolean,
): boolean {
  if (alreadyPrompted || startedAtMs === null) return false
  return nowMs - startedAtMs >= ADJUST_PROMPT_AFTER_MS
}
