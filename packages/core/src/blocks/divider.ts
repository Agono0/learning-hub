/**
 * A divider between parts of a page (DSG-15200..15204).
 *
 * One thin line across the page's own column, in the page's text colour and never a colour of its
 * own. It is never dashed, never thickened for print, never a page break and never a heading: a
 * divider starts no section, groups nothing, counts nothing and is never in the outline. A short
 * word may sit in the middle of the line with the line kept on both sides; with no word it is a
 * plain line and shows no gap. On a narrow page it runs the column's width and keeps the page's
 * margin, and a word longer than the column is cut at its edge rather than wrapped.
 */
export const DIVIDER_WORD_MAX = 40

export const DIVIDER_LABEL_KEY = 'designer.divider.label'

export const DIVIDER_WORD_KEY = 'designer.divider.word'

export const DIVIDER_HELP_KEY = 'designer.divider.help'

/** Where a divider is drawn: on the page or on paper. */
export type DividerSurface = 'screen' | 'print'

/** How much room the page's column gives the divider. */
export type DividerWidth = 'narrow' | 'column' | 'wide'

export interface DividerView {
  /** The word in the middle of the line, or null for a plain line. */
  word: string | null
  /** The line stays whole on both sides of the word. */
  wordPlacement: 'middle'
  /** The line is one hairline at every width and on paper. */
  thickness: '1px'
  /** Never dashed or dotted. */
  style: 'solid'
  /** The line's colour comes from the page's text tokens, never from the divider. */
  colorSource: 'page-text'
  /** A divider is not a heading and starts no section. */
  headingLevel: null
  /** Nothing is grouped or folded under a divider. */
  groups: false
  /** A divider is never counted in the page's numbers. */
  counted: false
  /** Never a page break, and never alone at a sheet edge. */
  pageBreak: false
  keepOffSheetEdge: boolean
  /** The line runs the page's own column, so it never keeps a wide width on a narrow page. */
  width: DividerWidth
  /** A word past the column's edge is cut, never wrapped onto the line's ends. */
  wordOverflow: 'clip'
  /** A plain line shows no empty gap where a word would sit. */
  gap: false
  /** The app says nothing about a divider (DSG-15200.7). */
  notice: null
}

/** The word a divider carries, cut at the app's limit and trimmed (DSG-15201.3). */
export function dividerWord(word: string | null | undefined): string | null {
  if (typeof word !== 'string') return null
  const trimmed = word.trim()
  if (trimmed.length === 0) return null
  return trimmed.slice(0, DIVIDER_WORD_MAX)
}

/** DSG-15200 to DSG-15204: what a page draws for a divider. */
export function dividerView(input: {
  word?: string | null
  surface?: DividerSurface
  width?: DividerWidth
}): DividerView {
  const word = dividerWord(input.word)
  return {
    word,
    wordPlacement: 'middle',
    thickness: '1px',
    style: 'solid',
    colorSource: 'page-text',
    headingLevel: null,
    groups: false,
    counted: false,
    pageBreak: false,
    keepOffSheetEdge: (input.surface ?? 'screen') === 'print',
    width: input.width ?? 'column',
    wordOverflow: 'clip',
    gap: false,
    notice: null,
  }
}
