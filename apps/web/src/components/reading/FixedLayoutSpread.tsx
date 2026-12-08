'use client'

/**
 * A fixed-layout book page (18/25 EPB-004, 18/37 VRT-001).
 *
 * The page is shown whole, not reflowed: a finished page is what the book's maker drew, and reflowing it breaks the
 * exercise layout Arabic textbooks depend on. Two things are decided here and nowhere else: which side the first page
 * of a spread sits on (the right in a right-to-left book), and the counter's own direction, because a number pair
 * around a slash lays out backwards inside an RTL block and shows the wrong page number.
 */
import React, {
  Fragment,
  useEffect,
  useRef,
  useState,
  type PointerEvent,
  type ReactNode,
} from 'react'
import {
  FIT_VIEW,
  PAGE_MAX_ZOOM,
  PAGE_MIN_ZOOM,
  clampScale,
  panBy,
  pinchScale,
  prefetchPages,
  swipeDirection,
  swipeTurnsPage,
  toggleZoom,
  zoomAt,
  type ZoomBox,
  type ZoomPoint,
  type ZoomState,
} from '@learning-hub/core/reading/reader-zoom'
import {
  firstPageSide,
  pageCounter,
  spreadAt,
  turnFrom,
  type FixedPage,
  type PageSide,
} from '@learning-hub/core/reading/reader-fixed'
import { type BookDirection } from '@learning-hub/core/reading/reader-direction'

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
    zoomReset: string
    /** The zoom as a percent, read out so a zoomed page is not mistaken for a fitted one. */
    zoomLevel: (percent: number) => string
    /** One step in, and one step out, for a screen with no pinch (a desktop, a keyboard, a mouse). */
    zoomIn: string
    zoomOut: string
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

  // Zoom and pan are physical and never mirror; only which swipe means "next" depends on the book's direction.
  const [zoom, setZoom] = useState<ZoomState>(FIT_VIEW)
  const stage = useRef<HTMLDivElement | null>(null)
  const drag = useRef<{ x: number; y: number; startX: number; moved: number } | null>(null)
  // Every finger on the page, by pointer id, and the pinch it started: two fingers are a scale
  // change anchored between them, one finger is a drag. Keeping the start state means the scale is
  // always the start scale times the finger ratio, never a running product that drifts.
  const fingers = useRef(new Map<number, ZoomPoint>())
  const pinch = useRef<{ distance: number; state: ZoomState } | null>(null)
  const pinched = useRef(false)
  const boxOf = () => {
    const r = stage.current?.getBoundingClientRect()
    const box: ZoomBox = { width: r?.width ?? 0, height: r?.height ?? 0 }
    return { box, rect: r }
  }
  // A new spread starts fitted: the zoom was for the page the reader was on.
  useEffect(() => setZoom(FIT_VIEW), [index])
  // Load the pages the reader is likely to turn to, so a turn shows the page instead of waiting for it.
  useEffect(() => {
    for (const n of prefetchPages(index, pages.length, per + 1, per)) {
      const page = pages[n]
      const url = page ? props.srcFor(page) : null
      if (url) new Image().src = url
    }
    // Deps are [index, pages.length, per]: srcFor is a fresh closure each render, and the page
    // list and the position are what decide what to load.
  }, [index, pages.length, per])

  const onDoubleClick = (e: React.MouseEvent) => {
    const { box, rect } = boxOf()
    if (!rect) return
    const focal = {
      x: e.clientX - (rect.left + rect.width / 2),
      y: e.clientY - (rect.top + rect.height / 2),
    }
    setZoom((z) => toggleZoom(z, focal, box, box))
  }
  const onPointerDown = (e: PointerEvent) => {
    fingers.current.set(e.pointerId, { x: e.clientX, y: e.clientY })
    ;(e.currentTarget as HTMLElement).setPointerCapture?.(e.pointerId)
    if (fingers.current.size >= 2) {
      // The second finger ends any drag and starts the pinch: a page dragged and pinched at once
      // goes where nobody asked, and the scale is measured from the fingers as they landed.
      pinched.current = true
      drag.current = null
      const [first, second] = [...fingers.current.values()]
      pinch.current =
        first && second
          ? { distance: Math.hypot(first.x - second.x, first.y - second.y), state: zoom }
          : null
      return
    }
    drag.current = { x: e.clientX, y: e.clientY, startX: e.clientX, moved: 0 }
  }
  const onPointerMove = (e: PointerEvent) => {
    if (fingers.current.has(e.pointerId)) {
      fingers.current.set(e.pointerId, { x: e.clientX, y: e.clientY })
    }
    if (fingers.current.size >= 2) {
      const [first, second] = [...fingers.current.values()]
      if (!first || !second) return
      const { box, rect } = boxOf()
      if (!rect) return
      const distance = Math.hypot(first.x - second.x, first.y - second.y)
      const centre = { x: (first.x + second.x) / 2, y: (first.y + second.y) / 2 }
      const focal: ZoomPoint = {
        x: centre.x - (rect.left + rect.width / 2),
        y: centre.y - (rect.top + rect.height / 2),
      }
      if (pinch.current === null) {
        pinch.current = { distance, state: zoom }
        return
      }
      const start = pinch.current
      setZoom(
        zoomAt(
          start.state,
          pinchScale(start.state.scale, start.distance, distance),
          focal,
          box,
          box,
        ),
      )
      return
    }
    const d = drag.current
    if (!d || zoom.scale <= PAGE_MIN_ZOOM) return
    const { box } = boxOf()
    const delta = { x: e.clientX - d.x, y: e.clientY - d.y }
    d.x = e.clientX
    d.y = e.clientY
    d.moved += Math.abs(delta.x) + Math.abs(delta.y)
    setZoom((z) => panBy(z, delta, box, box))
  }
  const onPointerUp = (e: PointerEvent) => {
    fingers.current.delete(e.pointerId)
    if (fingers.current.size === 0) pinch.current = null
    const wasPinching = pinched.current
    if (fingers.current.size === 0) pinched.current = false
    const d = drag.current
    drag.current = null
    if (!d || wasPinching) return
    const { box } = boxOf()
    const dx = e.clientX - d.startX
    // Only a clear horizontal flick turns the page, and only when the zoomed page is already at that edge.
    if (Math.abs(dx) < 60 || !swipeTurnsPage(zoom, dx, box, box)) return
    const turn = swipeDirection(direction, dx)
    if (turn) props.onTurn?.(turn === 'next' ? 'next' : 'prev')
  }

  // A page with no pinch still needs a way in: one press is half again, and the scale rule decides where it stops.
  const stepZoom = (direction: 1 | -1) => {
    const { box } = boxOf()
    const centre: ZoomPoint = { x: 0, y: 0 }
    setZoom((z) => zoomAt(z, clampScale(z.scale + direction * 0.5), centre, box, box))
  }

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
          // A page image is a page, not a thumbnail to optimise.
          <img
            src={src}
            alt={entry.page.text ?? labels.pageAlt(entry.page.index + 1)}
            className="block w-full select-none rounded-md shadow-sm"
            draggable={false}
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
            <h1 dir="auto" className="text-2xl font-bold text-strong">
              {props.title}
            </h1>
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
        <div
          ref={stage}
          className="touch-pan-y overflow-hidden"
          data-zoom={zoom.scale}
          onDoubleClick={onDoubleClick}
          onPointerDown={onPointerDown}
          onPointerMove={onPointerMove}
          onPointerUp={onPointerUp}
        >
          <div
            className="flex items-stretch justify-center gap-3"
            style={{
              transform: `translate(${zoom.offset.x}px, ${zoom.offset.y}px) scale(${zoom.scale})`,
              transformOrigin: 'center',
            }}
          >
            {placed.map((entry) => (
              <Fragment key={entry.page.index}>{figure(entry)}</Fragment>
            ))}
          </div>
        </div>
        <div className="mt-2 flex items-center justify-between gap-2 text-xs text-secondary">
          <span data-zoom-level>{labels.zoomLevel(Math.round(zoom.scale * 100))}</span>
          <span className="flex items-center gap-1">
            <button
              type="button"
              className="btn-ghost px-3 py-1"
              onClick={() => stepZoom(-1)}
              disabled={zoom.scale <= PAGE_MIN_ZOOM}
              aria-label={labels.zoomOut}
              data-zoom-out
            >
              −
            </button>
            <button
              type="button"
              className="btn-ghost px-3 py-1"
              onClick={() => stepZoom(1)}
              disabled={zoom.scale >= PAGE_MAX_ZOOM}
              aria-label={labels.zoomIn}
              data-zoom-in
            >
              +
            </button>
            <button
              type="button"
              className="btn-ghost px-3 py-1"
              onClick={() => setZoom(FIT_VIEW)}
              disabled={zoom.scale <= PAGE_MIN_ZOOM}
              data-zoom-reset
            >
              {labels.zoomReset}
            </button>
          </span>
        </div>
        <div className="mt-5 flex items-center justify-between border-t border-black/5 pt-3">
          {button('prev')}
          {button('next')}
        </div>
      </div>
    </div>
  )
}
