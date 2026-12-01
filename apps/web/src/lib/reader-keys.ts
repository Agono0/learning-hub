/**
 * The reader's keyboard model (spec 18/07 RAX-001).
 *
 * The bindings themselves live in the shortcut map's `reader` surface, so overrides, the cheat sheet and the
 * per-surface conflict check all work without the reader knowing about any of it. This module turns a combo
 * into a command, does the scroll arithmetic, and answers the two questions a keydown handler must ask first:
 * is this press mine, and what does "go to 12" mean. Pure, so it is tested without a DOM.
 */

/** One line of reading, in pixels (RAX-001 rule 5 proposal). */
export const READER_LINE_PX = 48
/** A screen of reading keeps this much of the previous screen, so a line is never cut in half. */
export const READER_SCREEN_OVERLAP_PX = 40
/** An annotation is announced by this many characters of its quote. */
export const ANNOUNCE_QUOTE_CHARS = 80

export type ReaderCommand =
  | { kind: 'scroll'; by: number }
  | { kind: 'heading'; step: 1 | -1 }
  | { kind: 'annotation'; step: 1 | -1 }
  | { kind: 'go-to' }
  | { kind: 'start' }
  | { kind: 'end' }

/** The command a combo means inside the reader, or null when the reader does not use it. */
export function readerCommandFor(combo: string, viewportPx: number): ReaderCommand | null {
  switch (combo) {
    case 'j':
      return { kind: 'scroll', by: READER_LINE_PX }
    case 'k':
      return { kind: 'scroll', by: -READER_LINE_PX }
    case 'space':
      return { kind: 'scroll', by: screenStep(viewportPx) }
    case 'shift+space':
      return { kind: 'scroll', by: -screenStep(viewportPx) }
    case ']':
      return { kind: 'heading', step: 1 }
    case '[':
      return { kind: 'heading', step: -1 }
    case 'n':
      return { kind: 'annotation', step: 1 }
    case 'p':
      return { kind: 'annotation', step: -1 }
    case 'g':
      return { kind: 'go-to' }
    case 'home':
      return { kind: 'start' }
    case 'end':
      return { kind: 'end' }
    default:
      return null
  }
}

/** One screen minus the overlap, never less than one line. */
export function screenStep(viewportPx: number): number {
  return Math.max(READER_LINE_PX, Math.round(viewportPx) - READER_SCREEN_OVERLAP_PX)
}

/**
 * A press is the reader's only when nothing that owns typing or the browser has it: a text field, the
 * go-to box itself, or a held ctrl/meta/alt (copy, select all, find). Shift is allowed because
 * `shift+space` is one of the bindings.
 */
export function readerKeyIgnored(
  target: { tagName?: string; isContentEditable?: boolean } | null,
  event: { ctrlKey?: boolean; metaKey?: boolean; altKey?: boolean },
): boolean {
  if (event.ctrlKey || event.metaKey || event.altKey) return true
  if (!target) return false
  if (target.isContentEditable) return true
  const tag = (target.tagName ?? '').toUpperCase()
  return tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT'
}

/** Arabic-Indic and Eastern Arabic-Indic digits become ASCII, so "١٢" and "12" are the same page. */
export function normalizeReaderDigits(raw: string): string {
  return raw.replace(/[\u0660-\u0669\u06F0-\u06F9]/g, (ch) => {
    const code = ch.charCodeAt(0)
    return String(code >= 0x06f0 ? code - 0x06f0 : code - 0x0660)
  })
}

export type GoToResult =
  { ok: true; index: number } | { ok: false; code: 'empty' | 'out-of-range'; max: number }

/** What the go-to box does with what was typed: a 1-based index inside the document, or why not. */
export function parseGoTo(raw: string, max: number): GoToResult {
  const text = normalizeReaderDigits(raw).trim()
  if (text === '') return { ok: false, code: 'empty', max }
  if (!/^\d+$/.test(text)) return { ok: false, code: 'out-of-range', max }
  const index = Number(text)
  if (index < 1 || index > max) return { ok: false, code: 'out-of-range', max }
  return { ok: true, index }
}

/** The next or previous entry in a sorted list, or null at the end of it. */
export function stepIndex(list: readonly number[], current: number, step: 1 | -1): number | null {
  if (step === 1) {
    for (const value of list) if (value > current) return value
    return null
  }
  let found: number | null = null
  for (const value of list) {
    if (value < current) found = value
  }
  return found
}

/** What the live region says when the reader lands on a heading. */
export function headingAnnouncement(text: string): string {
  return text.trim()
}

/** What the live region says when the reader lands on an annotation: the start of its quote. */
export function annotationAnnouncement(quote: string): string {
  const text = quote.trim()
  return text.length <= ANNOUNCE_QUOTE_CHARS ? text : `${text.slice(0, ANNOUNCE_QUOTE_CHARS)}…`
}

/** Where the reader can land with `[` and `]`: every page that carries a heading, in order. */
export function headingTargets(headings: readonly { page: number }[]): number[] {
  return [...new Set(headings.map((h) => h.page).filter((page) => page > 0))].sort((a, b) => a - b)
}

/** Where the reader can land with `n` and `p`: every page that carries an annotation, in order. */
export function annotationTargets(pages: readonly number[]): number[] {
  return [...new Set(pages.filter((page) => page > 0))].sort((a, b) => a - b)
}

/** The page a heading or annotation step lands on, or null when there is nothing further that way. */
export function stepTarget(
  targets: readonly number[],
  current: number,
  step: 1 | -1,
): number | null {
  return stepIndex(targets, current, step)
}
