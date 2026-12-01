/**
 * Margins, columns and line width (spec 18/42 PTN-005).
 *
 * Reflowable text gets a layout that keeps a line short enough to read: a cap at 80 characters, margins in
 * steps, and two columns only when the screen is wide enough for both to stay inside the cap. Justification
 * and hyphenation are the reader's choice, and hyphenation is offered per language, because a language whose
 * rules the platform does not know is better left unhyphenated than broken in the wrong place.
 */

export const MARGIN_STEPS = [0, 1, 2, 3, 4] as const
export const LINE_WIDTH_MAX_CHARS = 80
/** Below this width a second column would make both too narrow, so the layout stays single. */
export const TWO_COLUMN_MIN_WIDTH_PX = 900

export interface LayoutPrefs {
  /** Index into MARGIN_STEPS. */
  marginStep: number
  columns: 'auto' | 'one' | 'two'
  justify: boolean
  hyphenate: boolean
}

export const DEFAULT_LAYOUT: LayoutPrefs = {
  marginStep: 2,
  columns: 'auto',
  justify: false,
  hyphenate: false,
}

export interface ResolvedLayout {
  columns: 1 | 2
  marginPx: number
  /** The width a line of text may reach, from the character cap. */
  maxTextWidthPx: number
  justify: boolean
  hyphenate: boolean
}

/** Rough width of a character at the reader's size; the cap is expressed in characters, not pixels. */
export const CHAR_WIDTH_PX = 9

export function resolveLayout(
  widthPx: number,
  prefs: Partial<LayoutPrefs> = {},
  opts: { charWidthPx?: number } = {},
): ResolvedLayout {
  const layout = { ...DEFAULT_LAYOUT, ...prefs }
  const step = Math.min(MARGIN_STEPS.length - 1, Math.max(0, Math.round(layout.marginStep)))
  const marginPx = step * 16
  const inner = Math.max(0, widthPx - marginPx * 2)
  const charWidth = opts.charWidthPx ?? CHAR_WIDTH_PX
  const wantsTwo = layout.columns === 'two' || layout.columns === 'auto'
  const columns: 1 | 2 = wantsTwo && widthPx >= TWO_COLUMN_MIN_WIDTH_PX ? 2 : 1
  const columnWidth = inner / columns
  const maxTextWidthPx = Math.min(columnWidth, LINE_WIDTH_MAX_CHARS * charWidth)
  return { columns, marginPx, maxTextWidthPx, justify: layout.justify, hyphenate: layout.hyphenate }
}

/**
 * Whether hyphenation can be offered for a language. Only the languages the platform hyphenates are offered;
 * Arabic is not among them, because a wrong break inside a joined word is worse than a ragged edge.
 */
export function hyphenationAvailable(language: string | null | undefined): boolean {
  const lang = (language ?? '').trim().toLowerCase()
  if (lang === '') return false
  return ['en', 'de', 'fr', 'es', 'it', 'pt', 'nl', 'sv', 'no', 'da', 'fi', 'ru'].includes(
    lang.split('-')[0]!,
  )
}

/** The preview paragraph the layout panel shows, in the document's own script. */
export const LAYOUT_PREVIEW_KEY = 'l6.reader.layout.preview'
