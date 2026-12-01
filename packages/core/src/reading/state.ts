/**
 * Reading state (spec 18/16 SHE-003).
 *
 * One state per document: unread, reading, finished or paused, with whether progress set it or the reader did.
 * Progress moves a document from unread to reading once the reader is past the first page, and to finished at the
 * end. A finished document stays finished when it is reopened, because finishing is something the reader did and
 * scrolling back does not undo it. Paused is only ever the reader's own choice, and a paused document drops out of
 * the pace and catch-up views.
 *
 * Every change answers with the state to go back to, so the toast can undo it, and no transition touches a
 * reading position: state is a label on the document, not the place in it.
 */

export type ReadingState = 'unread' | 'reading' | 'finished' | 'paused'
export type StateSource = 'auto' | 'manual'

export interface StateRecord {
  state: ReadingState
  source: StateSource
}

export const DEFAULT_STATE: StateRecord = { state: 'unread', source: 'auto' }

export interface Transition {
  next: StateRecord
  /** What the toast restores. */
  undo: StateRecord
}

export interface ProgressReading {
  page: number
  pages: number | null
  percent: number
}

/** Progress moves unread to reading past the first page, and to finished at the end. */
export function onProgress(current: StateRecord, progress: ProgressReading): Transition {
  if (current.state === 'paused' || current.state === 'finished') {
    return { next: current, undo: current }
  }
  const atEnd =
    progress.pages !== null && progress.pages > 0
      ? progress.page >= progress.pages
      : progress.percent >= 99.5
  if (atEnd) return { next: { state: 'finished', source: 'auto' }, undo: current }
  if (progress.page > 1 || progress.percent > 0) {
    return { next: { state: 'reading', source: 'auto' }, undo: current }
  }
  return { next: current, undo: current }
}

/** The reader's own choice. Finishing early and pausing are manual, and are recorded as manual. */
export function setManually(current: StateRecord, state: ReadingState): Transition {
  return { next: { state, source: 'manual' }, undo: current }
}

/** Reopening a finished document leaves it finished. */
export function onReopen(current: StateRecord): Transition {
  return { next: current, undo: current }
}

/** Paused documents are left out of the pace and catch-up views. */
export function inPaceViews(current: StateRecord): boolean {
  return current.state !== 'paused'
}

export interface StateChip {
  wordKey: string
  /** A shape as well as the word, so the state is never carried by color alone. */
  shape: 'circle' | 'half' | 'check' | 'pause'
}

export function stateChip(state: ReadingState): StateChip {
  switch (state) {
    case 'unread':
      return { wordKey: 'l6.shelf.state.unread', shape: 'circle' }
    case 'reading':
      return { wordKey: 'l6.shelf.state.reading', shape: 'half' }
    case 'finished':
      return { wordKey: 'l6.shelf.state.finished', shape: 'check' }
    case 'paused':
      return { wordKey: 'l6.shelf.state.paused', shape: 'pause' }
  }
}
