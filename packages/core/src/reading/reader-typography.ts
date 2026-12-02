/**
 * Type for a page of Arabic or Latin text (spec 18/37 VRT-004).
 *
 * Two things make Arabic readable at the sizes people actually read at, and neither is a matter of taste. The size
 * scale is its own, because Arabic letters are shorter than Latin ones and carry marks above and below the line, so a
 * size that suits English looks small in Arabic. And the font stack must name an Arabic face first: a stack that
 * starts with a Latin face falls back to a different typeface on every device, which is what makes an imported book
 * stop looking like a book.
 *
 * The font itself, its licence and its download rules live in `arabic-fonts.ts`; this module decides what the page
 * asks the browser for.
 */

import {
  chooseFont,
  fontSize,
  lineHeight,
  type ArabicFont,
  type Script,
} from './arabic-fonts'
import type { ReaderSettings } from './reader-settings'

/** CSS stacks per font id. Every Arabic id names an Arabic face before any Latin fallback. */
export const FONT_STACKS: Readonly<Record<string, string>> = {
  'noto-naskh-arabic': "'Noto Naskh Arabic', 'Amiri', 'Geeza Pro', serif",
  amiri: "'Amiri', 'Noto Naskh Arabic', 'Geeza Pro', serif",
  'scheherazade-new': "'Scheherazade New', 'Noto Naskh Arabic', 'Geeza Pro', serif",
  'system-arabic': "'Noto Naskh Arabic', 'Geeza Pro', 'Segoe UI', serif",
  'serif-latin': "Georgia, 'Times New Roman', 'Noto Naskh Arabic', serif",
}

export interface AppliedType {
  font: ArabicFont
  fontFamily: string
  fontSizePx: number
  lineHeight: number
  /** Set when the reader's chosen font could not be used for this script. */
  noticeKey: string | null
}

/** The script the page needs a face for: the book's, not the interface's. */
export function scriptFor(direction: 'rtl' | 'ltr'): Script {
  return direction === 'rtl' ? 'arabic' : 'latin'
}

/**
 * What to put on the page element. A Latin-only face is refused for Arabic text and the reader is told, rather than
 * silently getting a face they did not choose.
 */
export function applyType(settings: ReaderSettings, direction: 'rtl' | 'ltr'): AppliedType {
  const script = scriptFor(direction)
  const choice = chooseFont(settings.fontId, script === 'arabic')
  return {
    font: choice.font,
    fontFamily: FONT_STACKS[choice.font.id] ?? FONT_STACKS['noto-naskh-arabic']!,
    fontSizePx: fontSize(script, settings.sizeLevel),
    lineHeight: lineHeight(settings.lineHeight),
    noticeKey: choice.noticeKey,
  }
}

/** The inline style the page carries. Kept as a plain object so the same numbers reach a test and the DOM. */
export function pageStyle(type: AppliedType): {
  fontFamily: string
  fontSize: string
  lineHeight: string
} {
  return {
    fontFamily: type.fontFamily,
    fontSize: `${type.fontSizePx}px`,
    lineHeight: String(type.lineHeight),
  }
}
