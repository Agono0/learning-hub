/**
 * A page's own header line (DSG-14200..14204).
 *
 * The line at the top of the page's column that shows the page's name, once, and the day the person
 * put under it. It never holds a name of its own, is never typed into, never renames the page and
 * never repeats as the page scrolls. A page with no name gets a plain empty line on screen and no
 * header at all in a printout or a file. The day is the one the person picked: it is never today's
 * day by itself, never changes when the page is opened on a later day, and a cleared day stays
 * cleared.
 */
import { formatDay } from '../blocks/date'

export const HEADER_HELP_KEY = 'designer.header.help'

/** Where the header line is being drawn: the page, a printout, or a page taken out as a file. */
export type HeaderSurface = 'page' | 'print' | 'file'

export interface HeaderLineView {
  /** The page's own name, or null when it has none. */
  title: string | null
  /** The day the person put under the name, written in the page's own form, or null. */
  date: string | null
  /** Whether the line is drawn at all. */
  shown: boolean
  /** The line stays at the top of the page's column and is never pinned to the window. */
  sticky: false
  placement: 'top-of-column'
  /** The name is never drawn larger than the page's own text. */
  sizeStep: 'body'
  /** A printout carries the header on its first sheet only. */
  printFirstSheetOnly: boolean
  /** A file keeps the header as its own first line. */
  exportFirstLine: boolean
  /** The header says nothing about itself (DSG-14200.7). */
  notice: null
}

/** DSG-14200 to DSG-14203: what a page draws for its header line. */
export function headerLineView(input: {
  title: string
  /** The day stored with the page, as the page holds it. */
  date?: string | null
  /** The page's own language, for the day's form and direction. */
  locale: string
  numerals?: string | null
  surface?: HeaderSurface
  /** The page is open in a small window, where the line is not drawn (DSG-14200.6). */
  narrow?: boolean
}): HeaderLineView {
  const surface = input.surface ?? 'page'
  const title = input.title.trim().length > 0 ? input.title : null
  const date = input.date ? formatDay(input.date, input.locale, input.numerals) : null
  // A small window drops the line; paper and a file drop it only when the page has no name.
  const shown = input.narrow === true ? false : surface === 'page' ? true : title !== null
  return {
    title,
    date,
    shown,
    sticky: false,
    placement: 'top-of-column',
    sizeStep: 'body',
    printFirstSheetOnly: surface === 'print',
    exportFirstLine: surface === 'file',
    notice: null,
  }
}

/**
 * DSG-14203: a page taken out as a file starts with its own name and, under it, its day. A page with
 * no name gives a file with no header line at all, and the app's own name is never added.
 */
export function headerExportLines(input: {
  title: string
  date?: string | null
  locale: string
  numerals?: string | null
}): string[] {
  const view = headerLineView({ ...input, surface: 'file' })
  if (view.title === null) return []
  return view.date ? [view.title, view.date] : [view.title]
}

/**
 * DSG-2803 rule 5 against DSG-14202.1: the printout puts the page's name at the top of the first
 * sheet (14202.1) and does not print the title twice when the page starts with its own title block
 * (rule 5). Both hold when the body's first block is a heading whose text is the page's name: the
 * header line then keeps only its date and the body's heading is the name.
 */
export function bodyOpensWithTitle(markdown: string, title: string): boolean {
  const name = title.replace(/\s+/g, ' ').trim().toLowerCase()
  if (name === '') return false
  const first = markdown.split(/\r?\n/).find((line) => line.trim() !== '')
  const match = first === undefined ? null : /^\s{0,3}#{1,6}\s+(.*?)(?:\s+#+)?\s*$/.exec(first)
  if (!match) return false
  return match[1]!.replace(/\s+/g, ' ').trim().toLowerCase() === name
}
