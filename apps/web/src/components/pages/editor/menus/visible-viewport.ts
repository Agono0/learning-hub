/**
 * The part of the page the reader can actually see.
 *
 * `window.innerHeight` is the layout viewport. On a phone it does not shrink
 * when the on-screen keyboard opens (iOS keeps the layout viewport at full
 * height and only the visual viewport gets shorter), and it ignores pinch-zoom.
 * A caret-anchored menu measured against it is therefore placed as if the
 * keyboard were not there: it lands under the keyboard with nothing on screen.
 * Anything that positions itself against the caret reads the visual viewport
 * here instead.
 */

export interface VisibleViewport {
  width: number
  height: number
  /** Left edge of the visible box inside the layout viewport (pinch-zoom pans). */
  offsetLeft: number
  /** Top edge of the visible box inside the layout viewport. */
  offsetTop: number
}

export interface CaretAnchor {
  left: number
  top: number
  bottom: number
}

/**
 * The visual viewport, or the layout viewport when the browser exposes none
 * (old Safari, some webviews). Never throws: a menu that is placed slightly
 * wrong still works, a menu that fails to render does not.
 */
export function readVisibleViewport(win: Window): VisibleViewport {
  const vv = win.visualViewport
  if (!vv) return { width: win.innerWidth, height: win.innerHeight, offsetLeft: 0, offsetTop: 0 }
  return { width: vv.width, height: vv.height, offsetLeft: vv.offsetLeft, offsetTop: vv.offsetTop }
}

/**
 * A caret rectangle from `getBoundingClientRect` (layout-viewport coordinates)
 * expressed in the visible box's own coordinates. A `position: fixed` menu is
 * measured against the visible box once the page is panned by a zoom or by the
 * keyboard scrolling the field into view, so the anchor has to move with it.
 */
export function toVisibleAnchor(anchor: CaretAnchor, viewport: VisibleViewport): CaretAnchor {
  return {
    left: anchor.left - viewport.offsetLeft,
    top: anchor.top - viewport.offsetTop,
    bottom: anchor.bottom - viewport.offsetTop,
  }
}
