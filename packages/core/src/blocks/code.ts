/**
 * A block that holds a short piece of code (DSG-14400..14404).
 *
 * The text exactly as it was typed or pasted: every space, every tab, every quote and bracket, with
 * no line trimmed and no character changed. It draws in a fixed width face at the page's own size,
 * always left to right even on an Arabic page, with a long line cut at the block's edge rather than
 * wrapped. Nothing is coloured, no language is guessed, no line numbers are added, and the app never
 * runs the text, never checks it and never sends it anywhere. A copy gives the whole text as plain
 * text, including the part of a line that is cut on screen, with nothing added around it.
 */
export const CODE_MAX_CHARS = 2000

export const CODE_LABEL_KEY = 'designer.code.label'

export const CODE_COPY_KEY = 'designer.code.copy'

export const CODE_LIMIT_KEY = 'designer.code.limit'

export const CODE_HELP_KEY = 'designer.code.help'

/** Marks that carry no width and must never show up as boxes (DSG-14403.2). */
const INVISIBLE = /[\u00AD\u200B-\u200F\u202A-\u202E\u2060-\u2064\u2066-\u2069\uFEFF]/g

/** The text a block holds, exactly as written, or null when it holds nothing. */
export function codeText(text: string | null | undefined): string | null {
  if (typeof text !== 'string') return null
  return text.length > 0 ? text : null
}

/** A paste keeps the text, drops the invisible marks and keeps tabs as tabs. */
export function pasteCode(raw: string): string {
  return raw.replace(INVISIBLE, '').replace(/\r\n?/g, '\n')
}

/** True when a paste is longer than the block holds, so it stopped at the limit. */
export function codeAtLimit(text: string): boolean {
  return text.length >= CODE_MAX_CHARS
}

/** The text after a paste: cut at the limit, with nothing else changed. */
export function clampCode(text: string): string {
  return text.slice(0, CODE_MAX_CHARS)
}

/** The one line the app shows when a paste stopped at the limit, or null while it fits. */
export function codeLimitNotice(text: string): string | null {
  return codeAtLimit(text) ? CODE_LIMIT_KEY : null
}

/** DSG-14401: a copy is the whole text, plain, with no marks added and no indentation changed. */
export function codeCopyText(text: string | null | undefined): string {
  return typeof text === 'string' ? text : ''
}

export interface CodeBlockView {
  /** The text as written, or null when the block holds none. */
  text: string | null
  /** A code block always draws left to right, even on a right to left page. */
  dir: 'ltr'
  /** A fixed width face, never the page's own text style. */
  font: 'mono'
  /** The same size as the page's own body text, on screen and on paper. */
  sizeStep: 'body'
  /** A long line is cut at the block's edge and never wrapped. */
  wrap: false
  /** Nothing is coloured and no language is guessed. */
  colouring: false
  language: null
  /** No line numbers are ever added. */
  lineNumbers: false
  /** The app never runs the text and never offers to. */
  run: false
  /** A printed block keeps its lines in order and prints no copy control. */
  printCopyControl: false
  /** The block says nothing about being empty (DSG-14400.7). */
  notice: null
}

/** DSG-14400 to DSG-14404: what a page draws for a code block. */
export function codeView(input: { text: string | null | undefined }): CodeBlockView {
  return {
    text: codeText(input.text),
    dir: 'ltr',
    font: 'mono',
    sizeStep: 'body',
    wrap: false,
    colouring: false,
    language: null,
    lineNumbers: false,
    run: false,
    printCopyControl: false,
    notice: null,
  }
}

/** DSG-14402: a printed block keeps its lines in their order, once each. */
export function codePrintLines(text: string | null | undefined): string[] {
  const value = codeText(text)
  return value === null ? [] : value.split('\n')
}
