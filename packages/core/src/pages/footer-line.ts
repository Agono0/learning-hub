/**
 * A page's footer line (DSG-14600..14604).
 *
 * One short line at the end of a page, typed in the page's menu rather than added as a block. It
 * sits after the last block, is kept with the page, is never repeated on a long page and never
 * pinned to the window. A page with no footer shows nothing at all at its end, and a line past the
 * limit is cut there with one line saying it stopped, never wrapped onto a second line, never
 * counted while typing, and never turned into a block. The app adds no name, version or link of its
 * own, and a printed page carries the footer once, at the end of its last sheet.
 */
export const FOOTER_MAX_CHARS = 140

export const FOOTER_LABEL_KEY = 'designer.footer.label'

export const FOOTER_LIMIT_KEY = 'designer.footer.limit'

export const FOOTER_HELP_KEY = 'designer.footer.help'

/** Where the footer is drawn: at the end of the page, on paper, or in a file. */
export type FooterSurface = 'page' | 'print' | 'file'

/** The footer a page holds, or null when it holds none. Spaces the person typed are kept. */
export function footerText(footer: string | null | undefined): string | null {
  if (typeof footer !== 'string') return null
  return footer.trim().length > 0 ? footer : null
}

/** True when the line has reached the app's limit, so the field stopped taking text. */
export function footerAtLimit(footer: string): boolean {
  return footer.length >= FOOTER_MAX_CHARS
}

/** The line as the page keeps it: cut at the limit, with nothing added and nothing trimmed. */
export function clampFooter(footer: string): string {
  return footer.slice(0, FOOTER_MAX_CHARS)
}

/** The one line the app shows when it stopped at the limit, or null while the line fits. */
export function footerLimitNotice(footer: string): string | null {
  return footerAtLimit(footer) ? FOOTER_LIMIT_KEY : null
}

export interface FooterLineView {
  /** The line as the page holds it, or null when the page has no footer. */
  text: string | null
  /** Whether anything is drawn at the end of the page. */
  shown: boolean
  /** The line comes after the page's last block and never above one. */
  placement: 'after-last-block'
  /** One line only: never wrapped onto a second line. */
  wrap: false
  /** The line is never repeated on a long page and never pinned to the window. */
  repeat: false
  sticky: false
  /** A footer is never a block the person can move (DSG-14604.1). */
  block: false
  /** The app adds no name, version or link of its own (DSG-14604.2). */
  appName: false
  /** A printed page carries the footer at the end of its last sheet, in the page's own size. */
  printLastSheetOnly: boolean
  sizeStep: 'body'
  /** A file ends with the footer and nothing above it. */
  separator: false
  /** The app says nothing about an empty footer (DSG-14600.7). */
  notice: null
}

/** DSG-14600 to DSG-14603: what a page draws for its footer line. */
export function footerLineView(input: {
  footer: string | null | undefined
  surface?: FooterSurface
}): FooterLineView {
  const surface = input.surface ?? 'page'
  const text = footerText(input.footer)
  return {
    text,
    shown: text !== null,
    placement: 'after-last-block',
    wrap: false,
    repeat: false,
    sticky: false,
    block: false,
    appName: false,
    printLastSheetOnly: surface === 'print',
    sizeStep: 'body',
    separator: false,
    notice: null,
  }
}

/**
 * DSG-14603: a page taken out as a file ends with its footer, written once as text with no rule or
 * separator above it, and a page with no footer adds no last line.
 */
export function footerExportLines(footer: string | null | undefined): string[] {
  const text = footerText(footer)
  return text === null ? [] : [text]
}
