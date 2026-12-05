/**
 * The scrubber that jumps through pages (spec 18/42 PTN-003).
 *
 * Dragging shows where it would land, with the page and its heading as the label, and nothing is stored until
 * the finger lifts: a scrub that is taken back must leave the reading position exactly where it was. A go-to
 * field does the same thing from the keyboard.
 */

export interface ScrubState {
  /** Where the thumb is now. */
  page: number
  /** Where the reader was when the scrub started, so a cancel can go back to it. */
  origin: number
  pageCount: number
  /** True once the reader released, which is the only moment the position is saved. */
  released: boolean
}

export function startScrub(page: number, pageCount: number): ScrubState {
  const total = Math.max(1, pageCount)
  const start = Math.min(total, Math.max(1, page))
  return { page: start, origin: start, pageCount: total, released: false }
}

/** Move the thumb. The page is clamped to the document, so a drag past the end stops at the end. */
export function scrubTo(state: ScrubState, page: number): ScrubState {
  const target = Math.min(state.pageCount, Math.max(1, Math.round(page)))
  return { ...state, page: target, released: false }
}

/** The label under the thumb: the page, and the heading when the document has one there. */
export function scrubLabel(page: number, heading?: string | null): string {
  const title = (heading ?? '').replace(/\s+/g, ' ').trim()
  return title === '' ? String(page) : `${page} · ${title}`
}

/** Release: this is the one call that may store a position. */
export function releaseScrub(state: ScrubState): { page: number; commit: true } {
  return { page: state.page, commit: true }
}

/** Cancel: the reader goes back to where the scrub started, and nothing is stored. */
export function cancelScrub(state: ScrubState): { page: number; commit: false } {
  return { page: state.origin, commit: false }
}

/** A page number typed into the go-to field, or null when it is not a page in this document. */
export function pageFromInput(raw: string, pageCount: number): number | null {
  const digits = raw
    .trim()
    .replace(/[\u0660-\u0669]/g, (d) => String(d.charCodeAt(0) - 0x0660))
    .replace(/[\u06F0-\u06F9]/g, (d) => String(d.charCodeAt(0) - 0x06f0))
  if (digits === '') return null
  const page = Number(digits)
  if (!Number.isInteger(page) || page < 1 || page > Math.max(1, pageCount)) return null
  return page
}

/** The message for a page that is not there, which names the range rather than refusing silently. */
export function pageOutOfRangeKey(): string {
  return 'l6.reader.scrub.outOfRange'
}

/** The range the message names: the first page and the last. */
export function pageOutOfRangeParams(pageCount: number): { first: number; n: number } {
  return { first: 1, n: Math.max(1, pageCount) }
}
