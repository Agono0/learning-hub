/**
 * Fixed layout and comics in EPUB (spec 18/25 EPB-004).
 *
 * A book made of page images is a book, not an error. This module decides layout from the OPF metadata and the page
 * viewport, plans the page images under a bound so a comic cannot fill the device, and keeps a text layer for search
 * and listening when the page file has one. Two smaller rules matter more than they look: an address with a percent
 * sign that is not a valid escape is used as it is instead of throwing, and short sections that are dropped are
 * counted in the import summary rather than vanishing without a word.
 */

export type Layout = 'reflow' | 'fixed'

export const MAX_PAGES = 400
export const MAX_IMAGE_BYTES = 8 * 1024 * 1024
export const MAX_TOTAL_BYTES = 200 * 1024 * 1024

export function detectLayout(meta: {
  renditionLayout?: string | null
  viewport?: string | null
  /** True when every spine item is an image, which is how a scan or a comic declares itself without saying so. */
  spineIsImages?: boolean
}): Layout {
  if ((meta.renditionLayout ?? '').toLowerCase() === 'pre-paginated') return 'fixed'
  if ((meta.viewport ?? '').trim() !== '') return 'fixed'
  if (meta.spineIsImages === true) return 'fixed'
  return 'reflow'
}

/** `page-progression-direction` from the spine: only `rtl` and `ltr` mean anything; `default` and junk are no answer. */
export function parseProgression(value: string | null | undefined): 'rtl' | 'ltr' | null {
  const v = (value ?? '').trim().toLowerCase()
  return v === 'rtl' || v === 'ltr' ? v : null
}

/** A percent that is not a valid escape is kept as written; `decodeURIComponent` throws on it. */
export function decodeHref(href: string): string {
  try {
    return decodeURIComponent(href)
  } catch {
    return href
  }
}

export interface PageImage {
  href: string
  bytes: number
  /** Alt text, which is the page's text for a screen reader. */
  alt?: string | null
  /** Text in the page file, kept for search and listening. */
  textLayer?: string | null
}

export type PagePlan =
  | { ok: true; pages: PageImage[]; noticeKey: string | null }
  | {
      ok: false
      reasonKey: 'l6.epub.pagesOverLimit' | 'l6.epub.imageTooBig' | 'l6.epub.totalTooBig'
      href: string | null
    }

/** The bound is checked before anything is stored, so a refusal leaves nothing behind. */
export function planPages(
  pages: readonly PageImage[],
  limits: { maxPages?: number; maxImageBytes?: number; maxTotalBytes?: number } = {},
): PagePlan {
  const maxPages = limits.maxPages ?? MAX_PAGES
  const maxImage = limits.maxImageBytes ?? MAX_IMAGE_BYTES
  const maxTotal = limits.maxTotalBytes ?? MAX_TOTAL_BYTES
  if (pages.length > maxPages) return { ok: false, reasonKey: 'l6.epub.pagesOverLimit', href: null }
  let total = 0
  for (const page of pages) {
    if (page.bytes > maxImage)
      return { ok: false, reasonKey: 'l6.epub.imageTooBig', href: page.href }
    total += page.bytes
  }
  if (total > maxTotal) return { ok: false, reasonKey: 'l6.epub.totalTooBig', href: null }
  return { ok: true, pages: [...pages], noticeKey: null }
}

/** Text options do not apply to a fixed layout book, and the panel says why instead of showing dead controls. */
export function textOptions(layout: Layout): { editable: boolean; noteKey: string | null } {
  return layout === 'fixed'
    ? { editable: false, noteKey: 'l6.epub.fixedNoTextOptions' }
    : { editable: true, noteKey: null }
}

/** An image only book that is not marked fixed gets the viewer anyway, with the truth on screen. */
export function imageOnlyNotice(hasText: boolean): string | null {
  return hasText ? null : 'l6.epub.noText'
}

/** Dropped short sections are counted, never silently removed. */
export function shortSectionSummary(dropped: number): string | null {
  return dropped > 0 ? 'l6.epub.shortSections' : null
}

export const MIN_CHAPTER_CHARS = 20
