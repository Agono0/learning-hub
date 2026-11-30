/**
 * A page's cover image (DSG-11900..11904).
 *
 * A cover is a picture at the top of one page and nothing more. It sits above the page's name, is
 * cropped to the page's width while keeping its own proportions, and is never stretched. A page
 * without a cover has no band at all, a cover that will not open leaves the plain top with no frame,
 * no error line and no second try, and a cover is never drawn in a list row. Nothing is written on
 * the picture, nothing is read out of it, and removing it leaves the page exactly as it was.
 */
import type { Page } from './types'

export const COVER_ADD_KEY = 'designer.cover.add'

export const COVER_REMOVE_KEY = 'designer.cover.remove'

export const COVER_HELP_KEY = 'designer.cover.help'

/** The band's own proportions. The picture is cropped into it, never squashed into it. */
export const COVER_BAND_ASPECT = '16 / 6'

/** Where a cover is being drawn: a page, its printout, or a list row. */
export type CoverSurface = 'page' | 'print' | 'list'

export interface CoverView {
  /** The picture's own address, or null when there is nothing to draw. */
  src: string | null
  /** The picture fills the band and is cropped, so it is never stretched (DSG-11900.3). */
  fit: 'cover'
  /** The band above the name, or null when the page has no cover to show. */
  band: { aspect: string } | null
  /** A page with no cover shows no empty band at the top (DSG-11900.4). */
  empty: boolean
  /** A cover carries no text, so it is drawn as a decoration with no description. */
  alt: ''
  /** A cover is never a link and sends nobody anywhere (DSG-11904.6). */
  href: null
  /** The picture is drawn at the paper's width in a printout and never across two pages. */
  printWidth: string | null
  pageBreakInside: 'avoid'
  /** The page's text is not held back for the picture (DSG-11902.4). */
  loading: 'lazy'
  /** A cover that fails shows nothing and says nothing (DSG-11903.2..3). */
  notice: null
  /** The app never retries a cover on its own (DSG-11903.5). */
  retry: false
}

/** The picture a page holds, if it holds one. A page's cover is only ever its own (DSG-11900.6). */
export function coverUrl(cover: Record<string, unknown> | null | undefined): string | null {
  if (!cover) return null
  const url = cover.url
  return typeof url === 'string' && url.trim().length > 0 ? url : null
}

/** DSG-11900 to DSG-11903: what a page draws for its cover. */
export function coverView(input: {
  cover: Record<string, unknown> | null | undefined
  surface: CoverSurface
  /** The picture was asked for and did not open. */
  failed?: boolean
}): CoverView {
  const url = coverUrl(input.cover)
  // A list row never shows a cover, and a failed or missing picture leaves the plain top.
  const src = input.surface === 'list' || input.failed ? null : url
  return {
    src,
    fit: 'cover',
    band: src ? { aspect: COVER_BAND_ASPECT } : null,
    empty: src === null,
    alt: '',
    href: null,
    printWidth: input.surface === 'print' && src ? '100%' : null,
    pageBreakInside: 'avoid',
    loading: 'lazy',
    notice: null,
    retry: false,
  }
}

/**
 * DSG-11901: taking a cover off leaves the name, the blocks and the settings as they were, keeps the
 * picture on the device, and asks for no confirmation and no undo.
 */
export function removeCover(page: Page): Page {
  return { ...page, cover: null }
}
