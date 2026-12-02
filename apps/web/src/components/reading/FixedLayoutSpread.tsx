'use client'

/**
 * A fixed-layout book page (18/25 EPB-004, 18/37 VRT-001).
 *
 * The page is shown whole, not reflowed: a finished page is what the book's maker drew, and reflowing it breaks the
 * exercise layout Arabic textbooks depend on. Two things are decided here and nowhere else: which side the first page
 * of a spread sits on (the right in a right-to-left book), and the counter's own direction, because a number pair
 * around a slash lays out backwards inside an RTL block and shows the wrong page number.
 */
import { Fragment, type ReactNode } from 'react'
import {
  firstPageSide,
  pageCounter,
  spreadAt,
  turnFrom,
  type FixedPage,
  type PageSide,
} from '@learning-hub/core'
import type { BookDirection } from '@learning-hub/core'

export interface FixedLayoutSpreadProps {
  title: string
  subtitle?: string
  pages: readonly FixedPage[]
  /** Page shown; a spread shows the page and its neighbour. */
  index: number
  direction: BookDirection
  /** Page image URLs, keyed by href. A page with no URL renders its text, never a broken image. */
  srcFor: (page: FixedPage) => string | null
  pagesPerSpread?: number
  onTurn?: (action: 'next' | 'prev') => void
  /**
   * Every word a person reads, from the catalog. A page caption says where the page sits in the spread, never in
   * English or Arabic prose, because this product speaks both.
   */
  labels: {
    next: string
    previous: string
    contents: string
    settings: string
    direction: string
    spreadSingle: string
    spreadDouble: string
    pageFirst: string
    pageSecond: string
    pageAlone: string
    /** A page image's alt text, for a page whose file carries no text of its own. */
    pageAlt: (number: number) => string
  }
  /** The reader that embeds this spread already draws its own header; it turns this off rather than draw two. */
  showHeader?: boolean
}

export function FixedLayoutSpread(props: FixedLayoutSpreadProps) {
  const { pages, index, direction, labels } = props
  const per = props.pagesPerSpread ?? 2
  const spread = spreadAt(pages, index, direction, per)
  const counter = pageCounter(index, pages.length)
  const firstSide = firstPageSide(direction)

  // Render in reading order and let the container's own direction place the pages: in an RTL block the first child is
  // laid out on the right, which is exactly where the first page of the spread belongs. Computing a physical left and
  // right here would mirror a second time and put page one on the wrong side.
  const placed = spread.pages.map((page, position) => ({
    page,
    side: (position === 0 ? firstSide : firstSide === 'right' ? 'left' : 'right') as PageSide,
    caption:
      spread.pages.length > 1
        ? position === 0
          ? labels.pageFirst
          : labels.pageSecond
        : labels.pageAlone,
  }))

  const figure = (entry: { page: FixedPage; side: PageSide; caption: string }) => {
    const src = props.srcFor(entry.page)
    return (
      <figure className="m-0 w-[48%]" data-page={entry.page.index} data-side={entry.side}>
        {src ? (
          // eslint-disable-next-line @next/next/no-img-element -- a page image is a page, not a thumbnail to optimise
          <img
            src={src}
            alt={entry.page.text ?? labels.pageAlt(entry.page.index + 1)}
            className="block w-full rounded-md shadow-sm"
          />
        ) : (
          <div className="min-h-[40vh] rounded-md border border-black/10 p-4 text-sm">
            {entry.page.text ?? ''}
          </div>
        )}
        <figcaption className="mt-1 text-xs text-secondary">{entry.caption}</figcaption>
      </figure>
    )
  }

  // The forward control sits on the edge the book turns toward: the left in an RTL book, the right in an LTR one. The
  // container carries the book's direction, so its first child lands on the START edge (right in RTL, left in LTR).
  // Source order is therefore previous then next in both directions, and the forward control lands at the end edge.
  const nextEdge = firstSide === 'right' ? 'left' : 'right'
  const prevEdge = nextEdge === 'left' ? 'right' : 'left'

  const button = (action: 'next' | 'prev'): ReactNode => {
    // A turn moves by a whole spread, so the control is enabled exactly when a turn would land somewhere: with two
    // pages on screen, "next" from the first page of a spread is the same spread again, and a button that looks ready
    // but does nothing is worse than a disabled one.
    const disabled = turnFrom(pages.length, index, action, per) === null
    return (
      <button
        type="button"
        className="btn-ghost inline-flex items-center gap-1.5 px-3 py-2 text-sm disabled:opacity-40"
        onClick={() => props.onTurn?.(action)}
        disabled={disabled}
        aria-label={action === 'next' ? labels.next : labels.previous}
      >
        {/* The arrow points at the edge the control sits on: outward, away from the page. Source order decides the side
            inside the button too, because the button inherits the block's direction. */}
        {action === 'prev' ? (prevEdge === 'left' ? '←' : '→') : null}
        <span className="hidden sm:inline">
          {action === 'next' ? labels.next : labels.previous}
        </span>
        {action === 'next' ? (nextEdge === 'left' ? '←' : '→') : null}
      </button>
    )
  }

  return (
    <div className="space-y-3">
      {props.showHeader !== false && (
        <header className="flex flex-wrap items-end justify-between gap-2">
          <div>
            <h1 className="text-2xl font-bold text-strong">{props.title}</h1>
            {props.subtitle && <p className="mt-1 text-sm text-secondary">{props.subtitle}</p>}
          </div>
          <div className="flex flex-wrap items-center gap-2 text-sm">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-neutral-100 px-2 py-0.5 text-xs font-medium text-neutral-700">
              {labels.direction}
            </span>
            <span className="btn-ghost px-3 py-2">{labels.contents}</span>
            <span className="btn-ghost px-3 py-2">{labels.settings}</span>
          </div>
        </header>
      )}

      <div
        className="panel"
        dir={direction}
        data-reader-direction={direction}
        data-first-side={firstSide}
      >
        <div className="mb-3 flex items-center justify-between gap-2 text-xs text-secondary">
          <span>{spread.pages.length > 1 ? labels.spreadDouble : labels.spreadSingle}</span>
          {/* The counter is its own direction: a number pair must not be re-ordered by the block around it. */}
          <span dir={counter.dir} data-page-counter>
            {counter.text}
          </span>
        </div>
        <div className="flex items-stretch justify-center gap-3">
          {placed.map((entry) => (
            <Fragment key={entry.page.index}>{figure(entry)}</Fragment>
          ))}
        </div>
        <div className="mt-5 flex items-center justify-between border-t border-black/5 pt-3">
          {button('prev')}
          {button('next')}
        </div>
      </div>
    </div>
  )
}
