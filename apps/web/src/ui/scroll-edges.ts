'use client'

/**
 * Which edges of a horizontal scroller still have content behind them.
 *
 * Wide content already scrolls inside itself (`.scroll-x`), but nothing said so: at phone widths a
 * column cut at the card edge reads as broken rather than as offscreen. The cue is a mask on the
 * scroller that fades an edge while there is more content in that direction and clears once there is
 * none. This is that measurement, once, for every scroller that shows it: `Tabs` grew the first copy
 * and the settings tables grew the second need, so the arithmetic lives here rather than in both.
 */
import { useEffect, useState, type RefObject } from 'react'

export interface ScrollEdges {
  /** Content is hidden past the leading edge (the right edge in Arabic). */
  start: boolean
  /** Content is hidden past the trailing edge (the left edge in Arabic). */
  end: boolean
}

/** Width of the faded band. */
const EDGE = '1.5rem'
/**
 * A wider band for a strip of pills or tabs. At 1.5rem the fade covers the tail of one short word,
 * which on a phone reads as a clipped letter rather than as "there is more this way"; a strip of
 * tab pills needs the cue to be unmistakable, because what it hides is another tab.
 */
export const STRIP_EDGE = '2.5rem'

/**
 * The mask for these edges, or `undefined` when nothing overflows. Direction comes from the
 * element, so an Arabic screen fades the edge the reader has not reached yet.
 */
export function scrollEdgeMask(
  { start, end }: ScrollEdges,
  rtl: boolean,
  edge: string = EDGE,
): string | undefined {
  if (!start && !end) return undefined
  const toward = rtl ? 'to left' : 'to right'
  const head = `transparent 0, #000 ${edge}`
  const tail = `#000 calc(100% - ${edge}), transparent 100%`
  if (start && end) return `linear-gradient(${toward}, ${head}, ${tail})`
  if (start) return `linear-gradient(${toward}, ${head})`
  return `linear-gradient(${toward}, ${tail})`
}

/**
 * Measures the scroller behind `ref` and re-measures on scroll, on resize and when its content
 * changes (a table whose rows arrive after the first paint).
 *
 * The returned mask goes on the scrolling element itself: a mask, not an overlay, so it works over
 * every surface the panel sits on and needs no colour of its own.
 */
export function useScrollEdges(
  ref: RefObject<HTMLElement | null>,
  edge: string = EDGE,
): string | undefined {
  return useScrollState(ref, edge).mask
}

/**
 * The same measurement, for callers that need to know which edges are live and not only what to
 * fade: a mask can hint that a strip scrolls, but a strip whose next item is cut needs something a
 * reader can also press. Returns the mask plus the two booleans behind it.
 */
export function useScrollState(
  ref: RefObject<HTMLElement | null>,
  edge: string = EDGE,
): ScrollEdges & { mask: string | undefined } {
  const [state, setState] = useState<ScrollEdges & { rtl: boolean }>({
    start: false,
    end: false,
    rtl: false,
  })

  useEffect(() => {
    const el = ref.current
    if (!el) return
    const measure = () => {
      const max = el.scrollWidth - el.clientWidth
      // RTL reports a negative scrollLeft in Chrome and Firefox; the magnitude is the distance in.
      const offset = Math.abs(el.scrollLeft)
      const rtl = getComputedStyle(el).direction === 'rtl'
      const next = { start: offset > 1, end: max > 1 && offset < max - 1, rtl }
      setState((prev) =>
        prev.start === next.start && prev.end === next.end && prev.rtl === next.rtl ? prev : next,
      )
    }
    measure()
    // A webfont that lands after the first paint widens the labels without resizing the scroller,
    // so neither the resize observer nor the mutation observer fires and the cue never appears.
    // One measurement when the fonts settle is enough.
    const fonts = (document as Document & { fonts?: FontFaceSet }).fonts
    void fonts?.ready.then(measure)
    el.addEventListener('scroll', measure, { passive: true })
    const ro = typeof ResizeObserver === 'function' ? new ResizeObserver(measure) : null
    ro?.observe(el)
    const mo = typeof MutationObserver === 'function' ? new MutationObserver(measure) : null
    mo?.observe(el, { childList: true, subtree: true })
    return () => {
      el.removeEventListener('scroll', measure)
      ro?.disconnect()
      mo?.disconnect()
    }
    // `edge` is not read here: it only feeds the mask computed below, so it is not a dependency
    // of this effect. Listing it re-ran the measurement on a width change it does not use.
  }, [ref])

  return {
    start: state.start,
    end: state.end,
    mask: scrollEdgeMask(state, state.rtl, edge),
  }
}
