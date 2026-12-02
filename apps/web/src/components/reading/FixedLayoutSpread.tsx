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
  labels: { next: string; previous: string; contents: string; settings: string }
}

const sideLabel = (side: PageSide, direction: BookDirection): string =>
  direction === 'rtl'
    ? side === 'right'
      ? 'الصفحة الأولى من المزدوجة، على اليمين'
      : 'الصفحة الثانية، على اليسار'
    : side === 'left'
      ? 'First page of the spread, on the left'
      : 'Second page, on the right'

export function FixedLayoutSpread(props: FixedLayoutSpreadProps) {
  const { pages, index, direction, labels } = props
  const spread = spreadAt(pages, index, direction, props.pagesPerSpread ?? 2)
  const counter = pageCounter(index, pages.length)
  const firstSide = firstPageSide(direction)

  // Render in reading order and let the container's own direction place the pages: in an RTL block the first child is
  // laid out on the right, which is exactly where the first page of the spread belongs. Computing a physical left and
  // right here would mirror a second time and put page one on the wrong side.
  const placed = spread.pages.map((page, position) => ({
    page,
    side: (position === 0 ? firstSide : firstSide === 'right' ? 'left' : 'right') as PageSide,
  }))

  const figure = (entry: { page: FixedPage; side: PageSide }) => {
    const src = props.srcFor(entry.page)
    return (
      <figure className="m-0 w-[48%]" data-page={entry.page.index} data-side={entry.side}>
        {src ? (
          // eslint-disable-next-line @next/next/no-img-element -- a page image is a page, not a thumbnail to optimise
          <img
            src={src}
            alt={entry.page.text ?? `Page ${entry.page.index + 1}`}
            className="block w-full rounded-md shadow-sm"
          />
        ) : (
          <div className="min-h-[40vh] rounded-md border border-black/10 p-4 text-sm">
            {entry.page.text ?? ''}
          </div>
        )}
        <figcaption className="mt-1 text-xs text-secondary">{sideLabel(entry.side, direction)}</figcaption>
      </figure>
    )
  }

  // The forward control sits on the edge the book turns toward: the left in an RTL book, the right in an LTR one. The
  // container carries the book's direction, so its first child lands on the START edge (right in RTL, left in LTR).
  // Source order is therefore previous then next in both directions, and the forward control lands at the end edge.
  const nextEdge = firstSide === 'right' ? 'left' : 'right'
  const prevEdge = nextEdge === 'left' ? 'right' : 'left'

  const button = (action: 'next' | 'prev'): ReactNode => {
    const disabled =
      action === 'next'
        ? index >= pages.length - 1
        : index <= 0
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
        <span className="hidden sm:inline">{action === 'next' ? labels.next : labels.previous}</span>
        {action === 'next' ? (nextEdge === 'left' ? '←' : '→') : null}
      </button>
    )
  }


  return (
    <div className="space-y-3">
      <header className="flex flex-wrap items-end justify-between gap-2">
        <div>
          <h1 className="text-2xl font-bold text-strong">{props.title}</h1>
          {props.subtitle && <p className="mt-1 text-sm text-secondary">{props.subtitle}</p>}
        </div>
        <div className="flex flex-wrap items-center gap-2 text-sm">
          <span className="inline-flex items-center gap-1.5 rounded-full bg-neutral-100 px-2 py-0.5 text-xs font-medium text-neutral-700">
            {direction === 'rtl' ? 'من اليمين إلى اليسار' : 'Left to right'}
          </span>
          <span className="btn-ghost px-3 py-2">{labels.contents}</span>
          <span className="btn-ghost px-3 py-2">{labels.settings}</span>
        </div>
      </header>

      <div className="panel" dir={direction} data-reader-direction={direction} data-first-side={firstSide}>
        <div className="mb-3 flex items-center justify-between gap-2 text-xs text-secondary">
          <span>
            {spread.pages.length > 1 ? 'صفحة مزدوجة' : 'صفحة واحدة'}
          </span>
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
