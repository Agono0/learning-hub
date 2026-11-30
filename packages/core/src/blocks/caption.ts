/**
 * A caption under a picture (DSG-15500..15504).
 *
 * The caption is part of its picture block, so it moves with the picture and is never a block of
 * its own. It keeps the line breaks the person typed, is never folded into the picture, sits under
 * the picture at every width, and is never counted. The app never writes one, never translates one
 * and never turns one into the picture's description for a screen reader: those stay two texts, and
 * a reader hears the description first and the caption once. A caption on a hidden picture is not
 * shown at all, and a caption typed before a picture was chosen shows only to the person editing.
 */
import { isRtlLanguage } from './date'

/** The most lines a caption may take. Past it the field stops taking text, with no message. */
export const CAPTION_MAX_LINES = 3

/** The most characters a caption may hold. The field stops there and says nothing. */
export const CAPTION_MAX_CHARS = 240

export const CAPTION_LABEL_KEY = 'designer.caption.label'

export const CAPTION_HELP_KEY = 'designer.caption.help'

/** The caption a picture block holds, or null when the person wrote none. */
export function captionText(caption: string | null | undefined): string | null {
  if (typeof caption !== 'string') return null
  return caption.trim().length > 0 ? caption : null
}

/**
 * DSG-15504.6: a caption longer than its limit is cut at the limit, and the app shows no line about
 * it. Line breaks beyond the last allowed line are cut with the rest.
 */
export function clampCaption(caption: string): string {
  const lines = caption.split('\n').slice(0, CAPTION_MAX_LINES)
  let kept = lines.join('\n')
  if (kept.length > CAPTION_MAX_CHARS) {
    kept = kept.slice(0, CAPTION_MAX_CHARS)
    const lastBreak = kept.lastIndexOf('\n')
    if (lastBreak > 0) kept = kept.slice(0, lastBreak)
  }
  return kept
}

/**
 * The caption's own direction, from its first strong letter (DSG-15503.2). A caption with no strong
 * letter takes the page's direction, so a caption of digits alone is never flipped.
 */
export function captionDirection(caption: string, pageLocale: string): 'ltr' | 'rtl' {
  const firstStrong = caption.match(/[\p{L}]/u)
  if (!firstStrong) return isRtlLanguage(pageLocale) ? 'rtl' : 'ltr'
  return /\p{Script=Arabic}|\p{Script=Hebrew}/u.test(firstStrong[0]) ? 'rtl' : 'ltr'
}

export interface CaptionView {
  /** The caption as the person typed it, or null when they wrote none. */
  text: string | null
  /** The caption's own direction, kept apart from the page's (DSG-15503.2). */
  dir: 'ltr' | 'rtl'
  /** The line breaks the person typed are kept (DSG-15500.4). */
  lines: number
  /** The caption is shown under the picture at every width, never beside it. */
  placement: 'under'
  /** A caption is never a block of its own and never counted (DSG-15500.6). */
  counted: false
  /** A caption is never written, translated or shortened by the app. */
  translated: false
  /** A screen reader hears the picture's description first, then the caption, once. */
  readAfter: 'description'
  /** The app says nothing about a caption, present or missing (DSG-15501.6). */
  notice: null
  /** Whether the caption is drawn at all. */
  shown: boolean
}

/** DSG-15500, DSG-15501 and DSG-15503: what a picture block draws for its caption. */
export function captionView(input: {
  caption: string | null | undefined
  /** The block holds a picture. */
  hasPicture: boolean
  /** The person hid the picture from the page (DSG-14100). */
  pictureHidden?: boolean
  /** The person reading is the page's editor rather than someone it was shared with. */
  editor?: boolean
  /** The page's own language, used only when the caption has no strong letter. */
  locale: string
}): CaptionView {
  const text = captionText(input.caption)
  const shown =
    text !== null && input.pictureHidden !== true && (input.hasPicture || input.editor === true)
  return {
    text,
    dir: captionDirection(text ?? '', input.locale),
    lines: text ? text.split('\n').length : 0,
    placement: 'under',
    counted: false,
    translated: false,
    readAfter: 'description',
    notice: null,
    shown,
  }
}
