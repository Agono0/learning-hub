/**
 * Reading display options (spec 18/24 CIT-006).
 *
 * Font, line spacing, letter spacing and column width, applied to reflowable text only. A fixed-layout PDF keeps its
 * own typography, so the panel says the options do not apply there rather than showing controls that quietly do
 * nothing. Arabic is never given a Latin-only font: the Arabic option is a separate list, because a Latin face with
 * no Arabic coverage does not fail visibly, it hands the text to whatever fallback the system picks and the reader
 * sees a different book than the one they chose. Syncing is a choice, off unless the reader turns it on.
 */

export interface DisplayPrefs {
  fontId: string
  /** 1.0 to 2.0. */
  lineSpacing: number
  /** In em, 0 to 0.2. */
  letterSpacing: number
  /** 40 to 80 characters. */
  columnWidth: number
  warmBackground: boolean
  /** Off by default: settings stay on this device until the reader says otherwise. */
  syncAcrossDevices: boolean
}

export const LINE_SPACING_MIN = 1
export const LINE_SPACING_MAX = 2
export const COLUMN_MIN = 40
export const COLUMN_MAX = 80
export const LETTER_SPACING_MAX = 0.2

export const DEFAULT_DISPLAY: DisplayPrefs = {
  fontId: 'serif',
  lineSpacing: 1.5,
  letterSpacing: 0,
  columnWidth: 65,
  warmBackground: true,
  syncAcrossDevices: false,
}

export interface FontOption {
  id: string
  /** 'system' fonts ship with the OS; 'bundled' ones ship with the app. */
  origin: 'system' | 'bundled'
  script: 'latin' | 'arabic'
}

/** The fonts the panel offers. Bundled faces need a licence check before they ship. */
export const FONTS: readonly FontOption[] = [
  { id: 'serif', origin: 'system', script: 'latin' },
  { id: 'sans', origin: 'system', script: 'latin' },
  { id: 'dyslexic', origin: 'bundled', script: 'latin' },
  { id: 'arabic-naskh', origin: 'system', script: 'arabic' },
  { id: 'arabic-sans', origin: 'system', script: 'arabic' },
]

export type LayoutKind = 'reflowable' | 'fixed'

function clamp(value: number, min: number, max: number, fallback: number): number {
  if (!Number.isFinite(value)) return fallback
  return Math.min(max, Math.max(min, value))
}

export function clampPrefs(prefs: DisplayPrefs): DisplayPrefs {
  return {
    ...prefs,
    lineSpacing: clamp(
      prefs.lineSpacing,
      LINE_SPACING_MIN,
      LINE_SPACING_MAX,
      DEFAULT_DISPLAY.lineSpacing,
    ),
    letterSpacing: clamp(prefs.letterSpacing, 0, LETTER_SPACING_MAX, 0),
    columnWidth: clamp(prefs.columnWidth, COLUMN_MIN, COLUMN_MAX, DEFAULT_DISPLAY.columnWidth),
  }
}

/** The font actually used: an Arabic document never gets a Latin-only face. */
export function resolveFont(prefs: DisplayPrefs, script: 'latin' | 'arabic'): string {
  const chosen = FONTS.find((f) => f.id === prefs.fontId)
  if (chosen !== undefined && chosen.script === script) return chosen.id
  return script === 'arabic' ? 'arabic-naskh' : DEFAULT_DISPLAY.fontId
}

export interface DisplayResult {
  /** CSS custom properties to set on the reading container. */
  vars: Record<string, string>
  /** The key of the note the panel shows, or null when the options apply. */
  note: string | null
  /** True when the panel should offer the controls at all. */
  editable: boolean
}

export function displayFor(
  prefs: DisplayPrefs,
  layout: LayoutKind,
  script: 'latin' | 'arabic',
): DisplayResult {
  const clamped = clampPrefs(prefs)
  if (layout === 'fixed') {
    return { vars: {}, note: 'l6.display.fixedNote', editable: false }
  }
  return {
    vars: {
      '--reading-font': resolveFont(clamped, script),
      '--reading-line-height': String(clamped.lineSpacing),
      '--reading-letter-spacing': `${clamped.letterSpacing}em`,
      '--reading-measure': `${clamped.columnWidth}ch`,
      '--reading-background': clamped.warmBackground ? '#faf6ee' : 'transparent',
    },
    note: null,
    editable: true,
  }
}

/** The preview shows the change before it is committed to the document. */
export function preview(prefs: DisplayPrefs, script: 'latin' | 'arabic'): DisplayResult {
  return displayFor(prefs, 'reflowable', script)
}
