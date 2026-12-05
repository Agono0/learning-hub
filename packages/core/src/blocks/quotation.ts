/**
 * A quotation block (DSG-13400..13404).
 *
 * The quotation keeps the page's own type and takes only the app's own size step, so no second font
 * is loaded. A decorative mark sits beside the first line, on the side the text runs from, and it is
 * never part of the text: the text is shown exactly as it was typed, never wrapped in quotation
 * marks, never shortened, and never folded behind an action. It is italic only when the person made
 * it italic. An author line appears only when one was written; the app fills in no source, date or
 * author, and it counts nothing. A link inside keeps its own text and takes the page's accent, or the
 * app's pair when that does not read.
 */
import { DEFAULT_ACCENT, MIN_CONTRAST, contrastRatio } from '../pages/accent'

/** The app's own size step for a quotation, in the page's type scale. */
export const QUOTATION_TYPE_STEP = 'lg'

/** The decorative mark. It is drawn beside the text and never written into it (rule 4). */
export const QUOTATION_MARK = '\u201C'

export interface QuotationBlockInput {
  /** The text as the person typed it. */
  text: string
  /** Their own italic choice, if they made one. */
  italic?: boolean
  /** Their own author line, if they wrote one. */
  author?: string | null
  /** The direction the text runs in. */
  direction: 'ltr' | 'rtl'
}

export interface QuotationView {
  text: string
  typeStep: string
  italic: boolean
  /** The decorative mark, or null when the person turned the mark off. */
  mark: string | null
  /** The mark sits on the logical start side, so it flips with the text's direction. */
  markSide: 'start'
  /** The direction the quotation's own text runs in. */
  dir: 'ltr' | 'rtl'
  /** The mark belongs to the first line only. */
  markFirstLineOnly: true
  /** Only an author the person wrote, never a filled in one. */
  author: string | null
  /** The quotation is never shortened, so there is no clamp to apply. */
  clamp: null
}

/** Rules 1 to 7: what the page draws for a quotation. */
export function quotationView(input: QuotationBlockInput): QuotationView {
  return {
    text: input.text,
    typeStep: QUOTATION_TYPE_STEP,
    italic: input.italic === true,
    mark: QUOTATION_MARK,
    markSide: 'start',
    dir: input.direction,
    markFirstLineOnly: true,
    author: input.author && input.author.trim().length > 0 ? input.author : null,
    clamp: null,
  }
}

/** DSG-13403: a link inside a quotation keeps the page's accent, or the app's pair if it fails. */
export function quotationLinkColor(pageAccent: string | null, surface: string): string {
  if (!pageAccent) return DEFAULT_ACCENT.value
  return contrastRatio(pageAccent, surface) >= MIN_CONTRAST ? pageAccent : DEFAULT_ACCENT.value
}

/** DSG-13404.7: the one sentence the help gives about a quotation block. */
export const QUOTATION_HELP_KEY = 'designer.quote.help'
