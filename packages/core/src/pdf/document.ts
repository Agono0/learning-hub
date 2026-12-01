/**
 * A PDF as the reader sees it (spec 18/02 PDF-001, PDF-003, PDF-009).
 *
 * Pure page and position arithmetic, so the reader, the tests and any future native viewer agree on
 * what "page 12, 40% down" means. Nothing here renders or parses a file.
 */

/** Zoom steps in the toolbar order. `fit-width` and `fit-page` are computed from the viewport. */
export const ZOOM_STEPS = ['fit-width', 'fit-page', 50, 75, 100, 125, 150, 200] as const
export type ZoomStep = (typeof ZOOM_STEPS)[number]

/** A file at or over this size opens with a warning and its page count before any page renders. */
export const LARGE_FILE_BYTES = 200 * 1024 * 1024

/** How many pages either side of the visible one render after it, when the reader is idle. */
export const NEIGHBOUR_PAGES = 1

export interface ReadingPosition {
  /** 1-based page number. */
  page: number
  /** How far down that page the reader is, 0 to 1. Stored with the page so zoom changes cannot move it. */
  fraction: number
}

export function clampPosition(p: ReadingPosition, pageCount: number): ReadingPosition {
  const last = Math.max(1, Math.trunc(pageCount))
  const page = Math.min(last, Math.max(1, Math.trunc(p.page)))
  const fraction = Number.isFinite(p.fraction) ? Math.min(1, Math.max(0, p.fraction)) : 0
  return { page, fraction }
}

/** The offset of a stored position in a continuous scroll, in page heights from the top of page 1. */
export function scrollOffset(p: ReadingPosition): number {
  return Math.max(0, p.page - 1) + Math.min(1, Math.max(0, p.fraction))
}

/** The position at a continuous scroll offset. Zoom changes the pixels, never this. */
export function positionFromScroll(offset: number, pageCount: number): ReadingPosition {
  const at = Math.max(0, offset)
  const page = Math.floor(at) + 1
  return clampPosition({ page, fraction: at - Math.floor(at) }, pageCount)
}

/**
 * The order pages should render in: the visible page first, then its neighbours, then outward. A
 * thousand page document therefore renders what the reader can see and nothing else.
 */
export function renderOrder(
  current: number,
  pageCount: number,
  neighbours = NEIGHBOUR_PAGES,
): number[] {
  const last = Math.max(1, Math.trunc(pageCount))
  const at = Math.min(last, Math.max(1, Math.trunc(current)))
  const out = [at]
  for (let d = 1; d <= Math.max(0, neighbours) + 20 && out.length < last; d++) {
    for (const p of [at + d, at - d]) if (p >= 1 && p <= last) out.push(p)
  }
  return out
}

/** Pages to render for a thumbnail rail: the visible range plus this many either side, never the file. */
export const THUMBNAIL_MARGIN = 20

export function thumbnailRange(first: number, last: number, pageCount: number): number[] {
  const total = Math.max(1, Math.trunc(pageCount))
  const from = Math.max(1, Math.min(first, last) - THUMBNAIL_MARGIN)
  const to = Math.min(total, Math.max(first, last) + THUMBNAIL_MARGIN)
  const out: number[] = []
  for (let p = from; p <= to; p++) out.push(p)
  return out
}

export function isLargeFile(bytes: number): boolean {
  return Number.isFinite(bytes) && bytes >= LARGE_FILE_BYTES
}

/** What a page the reader cannot draw shows instead: its number, and the file stays open. */
export interface PagePlaceholder {
  page: number
  reason: 'unavailable'
}

export function pagePlaceholder(page: number): PagePlaceholder {
  return { page, reason: 'unavailable' }
}

/** Reading progress as a whole percent of the document, 1 to 100 for any page of a real file. */
export function progressPercent(p: ReadingPosition, pageCount: number): number {
  const total = Math.max(1, Math.trunc(pageCount))
  const at = clampPosition(p, total)
  const raw = ((at.page + at.fraction) / total) * 100
  return Math.min(100, Math.max(1, Math.round(raw)))
}

/** The next and previous zoom step, so a keyboard shortcut and the toolbar agree. */
export function stepZoom(current: ZoomStep, direction: 1 | -1): ZoomStep {
  const i = ZOOM_STEPS.indexOf(current)
  const at = i === -1 ? ZOOM_STEPS.indexOf(100) : i
  const next = Math.min(ZOOM_STEPS.length - 1, Math.max(0, at + direction))
  return ZOOM_STEPS[next]!
}
