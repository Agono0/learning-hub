/**
 * Section progress (spec 18/48 OTL-006).
 *
 * How much of each section has been read, as a share computed on the device from where the reader is and where
 * each section starts. It is shown as text and a bar, it can be turned off, it is not shown for ink pages where
 * a page is a canvas rather than a stretch of text, and it can be reset. Nothing is sent anywhere to compute it.
 */
import type { OutlineEntry } from './build'

export interface SectionRange {
  id: string
  /** Share of the document where the section starts, 0 to 1. */
  from: number
  /** Share where the next section starts, or the end of the document. */
  to: number
}

export interface SectionRead {
  id: string
  percent: number
}

/** Section boundaries from page numbers. A document without pages gets none, rather than invented ones. */
export function sectionRanges(
  entries: readonly OutlineEntry[],
  totalPages: number,
): SectionRange[] {
  if (!Number.isFinite(totalPages) || totalPages <= 0) return []
  const withPages = entries.filter((e) => e.page !== null)
  const ranges: SectionRange[] = []
  withPages.forEach((entry, index) => {
    const next = withPages[index + 1]
    const from = Math.min(1, Math.max(0, ((entry.page ?? 1) - 1) / totalPages))
    const to =
      next === undefined
        ? 1
        : Math.min(1, Math.max(from, ((next.page ?? totalPages) - 1) / totalPages))
    ranges.push({ id: entry.id, from, to })
  })
  return ranges
}

/** How much of each section is behind the reader at `currentPage`. */
export function sectionProgress(
  entries: readonly OutlineEntry[],
  totalPages: number,
  currentPage: number,
): SectionRead[] {
  const ranges = sectionRanges(entries, totalPages)
  const at = Math.min(1, Math.max(0, (currentPage - 1) / totalPages))
  return ranges.map((range) => {
    const span = range.to - range.from
    const read = span <= 0 ? (at >= range.to ? 100 : 0) : ((at - range.from) / span) * 100
    return { id: range.id, percent: Math.round(Math.min(100, Math.max(0, read))) }
  })
}

/** Progress is off when the reader turned it off, and absent for an ink page. */
export function showSectionProgress(opts: { hidden: boolean; ink: boolean }): boolean {
  return !opts.hidden && !opts.ink
}

/** Reset on request: the reading shares start again from the reader's current place. */
export function resetProgress(): SectionRead[] {
  return []
}
