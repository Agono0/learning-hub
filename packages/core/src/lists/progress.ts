/**
 * List progress (spec 18/50 RLE-002).
 *
 * Progress is the share of the list's documents that are finished, with pages read as the secondary number. It is
 * computed from the documents the reader can see: an excluded document is left out of both the numerator and the
 * denominator rather than counted as unfinished, because a document the reader took out of the count is not a debt.
 * Nothing here resets progress on its own; resetting is a thing the reader does.
 */

import type { ReadingList } from './create'

export interface DocProgress {
  docId: string
  finished: boolean
  pagesRead: number
  pages: number
  /** Left out of the count entirely. */
  excluded?: boolean
}

export interface ProgressView {
  finished: number
  counted: number
  fraction: number
  percent: number
  pagesRead: number
  pages: number
  /** Ten cells, for a bar drawn from text. */
  bar: string
}

export const BAR_CELLS = 10

export function listProgress(
  list: ReadingList,
  progress: readonly DocProgress[],
  options: { hidden?: boolean } = {},
): ProgressView {
  if (options.hidden) {
    return { finished: 0, counted: 0, fraction: 0, percent: 0, pagesRead: 0, pages: 0, bar: '' }
  }
  const byDoc = new Map(progress.map((entry) => [entry.docId, entry]))
  let finished = 0
  let counted = 0
  let pagesRead = 0
  let pages = 0
  for (const item of list.items) {
    const entry = byDoc.get(item.docId)
    if (entry?.excluded) continue
    counted += 1
    pagesRead += entry?.pagesRead ?? 0
    pages += entry?.pages ?? 0
    if (entry?.finished) finished += 1
  }
  const fraction = counted === 0 ? 0 : finished / counted
  const filled = Math.round(fraction * BAR_CELLS)
  return {
    finished,
    counted,
    fraction,
    percent: Math.round(fraction * 100),
    pagesRead,
    pages,
    bar: `${'█'.repeat(filled)}${'░'.repeat(BAR_CELLS - filled)}`,
  }
}

/** The line under the bar, so the number is never the only thing a reader has to read. */
export function progressText(view: ProgressView): {
  key: 'l6.lists.progress'
  finished: number
  counted: number
} {
  return { key: 'l6.lists.progress', finished: view.finished, counted: view.counted }
}

/** Resetting is explicit and names the documents it applies to; nothing in this module calls it by itself. */
export function resetProgress(
  progress: readonly DocProgress[],
  docIds: readonly string[],
): DocProgress[] {
  const reset = new Set(docIds)
  return progress.map((entry) =>
    reset.has(entry.docId) ? { ...entry, finished: false, pagesRead: 0 } : entry,
  )
}
